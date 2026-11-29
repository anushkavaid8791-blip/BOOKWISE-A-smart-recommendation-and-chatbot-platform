import React, { useState, useRef, useEffect } from "react";
import { recAPI } from "../../services/api";
import { Heart, Star, Paperclip, X, Globe } from "../Icons";
import { useAuth } from "../../context/AuthContext";
import "./Chatbot.css";

const MOODS = [
  { label: "Cozy & Warm", key: "cozy" },
  { label: "Thrilling", key: "adventurous" },
  { label: "Romantic", key: "romantic" },
  { label: "Reflective", key: "relaxed" },
  { label: "Joyful", key: "happy" },
  { label: "Mysterious", key: "mystery" }
];

const LANGUAGES = [
  { id: "auto", label: "🌐 Auto" },
  { id: "hi", label: "🇮🇳 हिन्दी / Hinglish" },
  { id: "en", label: "🇬🇧 English" },
  { id: "es", label: "🇪🇸 Español" },
  { id: "fr", label: "🇫🇷 Français" }
];




function Chatbot({ onReadBook }) {
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Namaste & Hello! 📚 I am BookWise AI. Ask me anything in English, हिन्दी, or Hinglish! You can pick a mood, search recommendations, or attach a book excerpt/document (📎) to discuss."
    }
  ]);

  const [input, setInput] = useState("");
  const [activeMood, setActiveMood] = useState("");
  const [selectedLang, setSelectedLang] = useState("auto");
  const [attachedDoc, setAttachedDoc] = useState(null); // { name: string, text: string }
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const { toggleWishlist, isBookWishlisted } = useAuth();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      setAttachedDoc({
        name: file.name,
        text: typeof text === "string" ? text : ""
      });

      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: `📄 **Document loaded: "${file.name}"**\nI am now analyzing this text. Ask me to summarize it, explain key characters, or answer any question in Hindi, Hinglish, or English!`
        }
      ]);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const sendMessage = async (preset = null) => {
    const textToSend = preset ? preset.label : input.trim();
    if (!textToSend || loading) return;

    if (preset) setActiveMood(preset.label);

    const userMsg = { sender: "user", text: textToSend };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      if (preset) {
        // Mood Preset clicked: fetch book recommendations for that mood
        let books = [];
        let replyIntro = "";

        if (preset.key === "mystery") {
          books = await recAPI.byGenre("mystery");
          replyIntro = "Here are edge-of-your-seat mysteries to keep your heart racing:";
        } else {
          books = await recAPI.byMood(preset.key);
          replyIntro = `Here are handpicked books matching your ${preset.label} mood:`;
        }

        const botMsg = {
          sender: "bot",
          text: replyIntro,
          books: Array.isArray(books) ? books.slice(0, 3) : []
        };
        setMessages((prev) => [...prev, botMsg]);
      } else {
        // Free-form conversational message: call multilingual chat with document context
        const res = await recAPI.chat({
          message: textToSend,
          history: messages,
          language: selectedLang,
          bookContext: attachedDoc?.text || ""
        });

        const replyText = typeof res === "object" && res !== null ? res.reply : res;
        const newBooks = typeof res === "object" && res !== null && Array.isArray(res.books) ? res.books : [];

        const botMsg = {
          sender: "bot",
          text: replyText || "I'd love to help you find that book. Tell me more about what themes you enjoy!",
          books: newBooks
        };
        setMessages((prev) => [...prev, botMsg]);
      }
    } catch (err) {
      console.warn("Chatbot request failed:", err);
      const isHindi = /[\u0900-\u097F]/.test(textToSend) || selectedLang === "hi";
      const isHinglish = !isHindi && (
        textToSend.includes("batao") || textToSend.includes("kitab") ||
        textToSend.includes("yaar") || textToSend.includes("bhai") || textToSend.includes("karo")
      );
      const errorMsg = isHindi
        ? "क्षमा करें! अभी BookWise AI से जुड़ने में समस्या हो रही है। कृपया कुछ देर बाद पुनः प्रयास करें।"
        : isHinglish
        ? "Oops yaar! Abhi server se connect nahi ho raha. Thodi der baad try karo 🙏"
        : "Oops! Could not connect to BookWise AI right now. Please check your internet and try again.";
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: errorMsg, books: [] }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") sendMessage();
  };

  const handleWishlistBook = async (book) => {
    if (toggleWishlist) {
      await toggleWishlist(book);
    }
  };

  return (
    <div className="chatbot-card">
      {/* Header */}
      <div className="chatbot-header">
        <div className="header-brand">
          <div className="logo-badge">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3L1 9L12 15L21 10.09V17H23V9M5 13.18V17.18L12 21L19 17.18V13.18L12 17L5 13.18Z" />
            </svg>
          </div>
          <div>
            <h3>BookWise <span>AI</span></h3>
            <p>MULTILINGUAL LITERARY COMPANION</p>
          </div>
        </div>
      </div>

      {/* Multilingual Language Selector Bar */}
      <div className="chatbot-lang-bar">
        <span className="lang-label">LANGUAGE:</span>
        {LANGUAGES.map((lang) => (
          <button
            key={lang.id}
            className={`lang-chip ${selectedLang === lang.id ? "active" : ""}`}
            onClick={() => setSelectedLang(lang.id)}
            title={`Set language to ${lang.label}`}
          >
            {lang.label}
          </button>
        ))}
      </div>

      {/* Messages Feed */}
      <div className="chatbot-messages">
        {messages.map((m, idx) => (
          <div key={idx} className={`msg-group ${m.sender}`}>
            <span className="msg-author">{m.sender === "user" ? "YOU" : "BOOKWISE AI"}</span>
            <div className="bubble">
              <div style={{ whiteSpace: "pre-wrap", lineHeight: "1.55" }}>
                {m.text}
              </div>

              {/* Render Recommended Books Inside Chatbot */}
              {m.books && m.books.length > 0 && (
                <div style={{ marginTop: "12px", display: "flex", flexDirection: "column", gap: "8px" }}>
                  {m.books.map((b, bIdx) => {
                    const wishlisted = isBookWishlisted ? isBookWishlisted(b._id, b.title) : false;
                    return (
                      <div
                        key={bIdx}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "8px 12px",
                          background: "#fafaf8",
                          border: "1px solid #e2ded8",
                          borderRadius: "8px",
                          fontSize: "12px"
                        }}
                      >
                        <div style={{ flex: 1, paddingRight: "8px" }}>
                          <strong style={{ display: "block", color: "#10192D", fontSize: "13px" }}>
                            {b.title}
                          </strong>
                          <span style={{ color: "#7A7265" }}>by {b.author}</span>
                          {b.reason && (
                            <p style={{ margin: "4px 0 0", color: "#555", fontStyle: "italic", fontSize: "11px" }}>
                              "{b.reason}"
                            </p>
                          )}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                          {onReadBook && (
                            <button
                              onClick={() => onReadBook(b)}
                              style={{
                                background: "#c9724d",
                                color: "#ffffff",
                                border: "none",
                                borderRadius: "4px",
                                cursor: "pointer",
                                padding: "4px 8px",
                                fontSize: "11px",
                                fontWeight: "600",
                                display: "flex",
                                alignItems: "center",
                                gap: "3px"
                              }}
                              title="Read this book"
                            >
                              📖 Read
                            </button>
                          )}
                          <button
                            onClick={() => handleWishlistBook(b)}
                            style={{
                              background: "none",
                              border: "none",
                              cursor: "pointer",
                              color: wishlisted ? "#c9724d" : "#999",
                              padding: "4px"
                            }}
                            title={wishlisted ? "In Wishlist" : "Add to Wishlist"}
                          >
                            <Heart size={16} fill={wishlisted ? "currentColor" : "none"} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="msg-group bot">
            <span className="msg-author">BOOKWISE AI</span>
            <div className="bubble" style={{ fontStyle: "italic", color: "#7A7265" }}>
              Reading and formulating response in {selectedLang === "auto" ? "your language" : selectedLang}...
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Mood Selector Pills */}
      <div className="mood-container">
        <span className="mood-label">WHAT'S THE MOOD TODAY?</span>
        <div className="mood-chips">
          {MOODS.map((m) => (
            <button
              key={m.label}
              className={`mood-pill ${activeMood === m.label ? "active" : ""}`}
              onClick={() => sendMessage(m)}
              disabled={loading}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Attached Document Banner */}
      {attachedDoc && (
        <div className="chat-attachment-bar">
          <span className="attachment-pill">
            📄 Analyzing: <strong>{attachedDoc.name}</strong>
          </span>
          <button
            className="attachment-remove"
            onClick={() => setAttachedDoc(null)}
            title="Remove document"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Input Area with File Upload 📎 */}
      <div className="chatbot-input-bar">
        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          accept=".txt,.md,.text"
          style={{ display: "none" }}
        />

        <button
          type="button"
          className="attach-btn"
          onClick={() => fileInputRef.current?.click()}
          title="Upload book / document (.txt, .md) to ask questions"
        >
          <Paperclip size={18} />
        </button>

        <input
          type="text"
          placeholder={
            attachedDoc
              ? `Ask anything about ${attachedDoc.name}...`
              : selectedLang === "hi"
              ? "हिंदी या हिंग्लिश में कुछ भी पूछें..."
              : "Ask in Hindi, Hinglish, or English..."
          }
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading}
        />

        <button className="send-btn" onClick={() => sendMessage()} disabled={loading}>
          {loading ? "..." : "SEND"}
        </button>
      </div>
    </div>
  );
}

export default Chatbot;