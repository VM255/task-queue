package infrastructure

import (
	"encoding/json"
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

// WebSocketHub manages all active WebSocket connections
// LEARNING: This is the classic "hub" pattern for real-time communication
// It broadcasts messages to all connected clients
type WebSocketHub struct {
	// Registered clients
	// LEARNING: map with mutex is the standard concurrent map pattern in Go
	clients map[*Client]bool
	mu      sync.RWMutex

	// Inbound messages from clients
	broadcast chan []byte

	// Register requests
	register chan *Client

	// Unregister requests
	unregister chan *Client

	// Graceful shutdown
	done chan struct{}
}

// Client represents a single WebSocket connection
type Client struct {
	hub  *WebSocketHub
	conn *websocket.Conn
	send chan []byte // Buffered channel for outbound messages
}

// WebSocket upgrader configuration
// LEARNING: CheckOrigin allows all origins for development; restrict in production
var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		return true // Allow all origins in development
	},
}

// NewWebSocketHub creates a new hub
func NewWebSocketHub() *WebSocketHub {
	return &WebSocketHub{
		broadcast:  make(chan []byte, 256),
		register:   make(chan *Client),
		unregister: make(chan *Client),
		clients:    make(map[*Client]bool),
		done:       make(chan struct{}),
	}
}

// Run starts the hub's event loop
// LEARNING: This is the central goroutine that coordinates all WebSocket activity
func (h *WebSocketHub) Run() {
	for {
		select {
		case client := <-h.register:
			h.mu.Lock()
			h.clients[client] = true
			h.mu.Unlock()
			Logger.Info("Client connected", "clients", len(h.clients))

		case client := <-h.unregister:
			h.mu.Lock()
			if _, ok := h.clients[client]; ok {
				delete(h.clients, client)
				close(client.send)
			}
			h.mu.Unlock()
			Logger.Info("Client disconnected", "clients", len(h.clients))

		case message := <-h.broadcast:
			h.mu.RLock()
			for client := range h.clients {
				select {
				case client.send <- message:
				default:
					// Client's send buffer is full, close it
					close(client.send)
					delete(h.clients, client)
				}
			}
			h.mu.RUnlock()

		case <-h.done:
			return
		}
	}
}

// Shutdown gracefully closes all connections
func (h *WebSocketHub) Shutdown() {
	close(h.done)

	h.mu.Lock()
	for client := range h.clients {
		close(client.send)
		client.conn.Close()
		delete(h.clients, client)
	}
	h.mu.Unlock()
}

// Broadcast sends a message to all connected clients
func (h *WebSocketHub) Broadcast(message interface{}) {
	data, err := json.Marshal(message)
	if err != nil {
		Logger.Error("Failed to marshal broadcast message", "error", err)
		return
	}

	select {
	case h.broadcast <- data:
	case <-time.After(100 * time.Millisecond):
		Logger.Warn("Broadcast channel full, dropping message")
	}
}

// BroadcastJobUpdate sends job status updates to all clients
func (h *WebSocketHub) BroadcastJobUpdate(jobID string, status string, data interface{}) {
	msg := map[string]interface{}{
		"type":   "job_update",
		"job_id": jobID,
		"status": status,
		"data":   data,
		"time":   time.Now().Unix(),
	}
	h.Broadcast(msg)
}

// BroadcastStats sends system statistics
func (h *WebSocketHub) BroadcastStats(stats interface{}) {
	msg := map[string]interface{}{
		"type":  "stats",
		"data":  stats,
		"time":  time.Now().Unix(),
	}
	h.Broadcast(msg)
}

// HandleWebSocket upgrades HTTP to WebSocket and registers client
func (h *WebSocketHub) HandleWebSocket(c *gin.Context) {
	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		Logger.Error("WebSocket upgrade failed", "error", err)
		return
	}

	client := &Client{
		hub:  h,
		conn: conn,
		send: make(chan []byte, 256),
	}

	h.register <- client

	// Start goroutines for reading and writing
	go client.writePump()
	go client.readPump()
}

// readPump reads messages from the WebSocket connection
func (c *Client) readPump() {
	defer func() {
		c.hub.unregister <- c
		c.conn.Close()
	}()

	c.conn.SetReadLimit(512 * 1024) // 512KB max message size
	c.conn.SetReadDeadline(time.Now().Add(60 * time.Second))
	c.conn.SetPongHandler(func(string) error {
		c.conn.SetReadDeadline(time.Now().Add(60 * time.Second))
		return nil
	})

	for {
		_, _, err := c.conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				Logger.Error("WebSocket read error", "error", err)
			}
			break
		}
		// Process client messages here if needed
	}
}

// writePump writes messages to the WebSocket connection
func (c *Client) writePump() {
	ticker := time.NewTicker(54 * time.Second) // Ping interval
	defer func() {
		ticker.Stop()
		c.conn.Close()
	}()

	for {
		select {
		case message, ok := <-c.send:
			c.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if !ok {
				c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			c.conn.WriteMessage(websocket.TextMessage, message)

		case <-ticker.C:
			c.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}
