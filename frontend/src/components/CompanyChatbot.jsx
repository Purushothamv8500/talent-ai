import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, X, Bot, RefreshCw, Sparkles, MapPin, Briefcase, HelpCircle } from 'lucide-react';

export default function CompanyChatbot({ company, jobs }) {
  const [isOpen, setIsOpen] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputVal, setInputVal] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  // Default welcome setup
  useEffect(() => {
    if (messages.length === 0 && company) {
      setMessages([
        {
          id: 1,
          sender: 'bot',
          text: `Hi there! 👋 I am the AI Recruiter Assistant for ${company.name}. How can I help you today?`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  }, [company, messages.length]);

  // Show tooltip after 2.5 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isOpen) {
        setShowTooltip(true);
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, [isOpen]);

  // Auto scroll to bottom
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  const toggleChat = () => {
    setIsOpen(!isOpen);
    setShowTooltip(false);
  };

  const handleSuggestionClick = (suggestionText) => {
    sendMessage(suggestionText);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!inputVal.trim()) return;
    sendMessage(inputVal);
  };

  const sendMessage = (text) => {
    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputVal('');
    setIsTyping(true);

    // Generate response with a natural typing delay
    setTimeout(() => {
      const botResponse = generateAIResponse(text);
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        sender: 'bot',
        text: botResponse,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
      setIsTyping(false);
    }, 1200);
  };

  const generateAIResponse = (text) => {
    const query = text.toLowerCase().trim();

    // 1. MATCH JOBS & CAREERS
    if (
      query.includes('job') ||
      query.includes('career') ||
      query.includes('opening') ||
      query.includes('hiring') ||
      query.includes('position') ||
      query.includes('work') ||
      query.includes('apply') ||
      query.includes('role')
    ) {
      if (jobs && jobs.length > 0) {
        const jobsList = jobs.map(j => `• **${j.title}** (${j.department} · ${j.location})`).join('\n');
        return `We are currently hiring for the following roles at **${company.name}**:\n\n${jobsList}\n\nTo apply, please click on the **Careers** tab at the top of the page, choose a position, and upload your resume! 🚀`;
      } else {
        return `We do not have any specific open roles listed right now at **${company.name}**, but we are always looking for exceptional talent. You can check back on the **Careers** tab later or use our **Contact** page to submit a general inquiry!`;
      }
    }

    // 2. MATCH ABOUT & CULTURE
    if (
      query.includes('about') ||
      query.includes('who are you') ||
      query.includes('what is') ||
      query.includes('culture') ||
      query.includes('mission') ||
      query.includes('history') ||
      query.includes('value')
    ) {
      return `**${company.name}** is a leading organization in the **${company.industry || 'Tech'}** sector.\n\nHere's our profile:\n"${company.description || 'Dedicated to innovation and delivering state-of-the-art experiences.'}"\n\nOur team values creative problem solving, cross-functional collaboration, and building high-impact technology.`;
    }

    // 3. MATCH CONTACT & ADDRESS
    if (
      query.includes('contact') ||
      query.includes('reach') ||
      query.includes('address') ||
      query.includes('where') ||
      query.includes('location') ||
      query.includes('email') ||
      query.includes('phone') ||
      query.includes('office') ||
      query.includes('hq') ||
      query.includes('headquarters')
    ) {
      const contactInfo = [];
      if (company.address) contactInfo.push(`📍 **HQ**: ${company.address}`);
      if (company.email) contactInfo.push(`📧 **Email**: ${company.email}`);
      if (company.phone) contactInfo.push(`📞 **Phone**: ${company.phone}`);
      if (company.website) contactInfo.push(`🌐 **Website**: [${company.website}](${company.website})`);

      if (contactInfo.length > 0) {
        return `You can get in touch with **${company.name}** through the following channels:\n\n${contactInfo.join('\n')}\n\nYou can also write to us directly by navigating to the **Contact** page.`;
      }
      return `We'd love to hear from you! Please go to the **Contact** page at the top of the screen to send us a direct message.`;
    }

    // 4. MATCH SERVICES
    if (
      query.includes('service') ||
      query.includes('product') ||
      query.includes('what do you do') ||
      query.includes('offer') ||
      query.includes('business')
    ) {
      return `**${company.name}** specializes in **${company.industry || 'delivering cutting-edge solutions'}**.\n\nYou can discover our full portfolio of services and products by checking out the **Services** tab at the top of the screen. Let me know if you want to know about open positions!`;
    }

    // 5. GREETINGS
    if (
      query === 'hi' ||
      query === 'hello' ||
      query === 'hey' ||
      query === 'greetings' ||
      query === 'hola'
    ) {
      return `Hello! How can I assist you with **${company.name}** today? Feel free to ask about open jobs, company culture, locations, or services!`;
    }

    // 6. DEFAULT FALLBACK
    return `That's an interesting question! I am trained to provide information about **${company.name}**, including open jobs, company culture, offices, and services. \n\nFor general inquiries, feel free to submit a message on our **Contact** page or ask me about open roles!`;
  };

  const clearChat = () => {
    setMessages([
      {
        id: Date.now(),
        sender: 'bot',
        text: `Chat reset. How can I help you learn about **${company.name}** today?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  const isVaultSphere = company.slug === 'vaultsphereai';

  const defaultSuggestions = [
    { text: 'What roles are open?', icon: Briefcase },
    { text: 'About the company', icon: Sparkles },
    { text: 'Where is the office?', icon: MapPin },
    { text: 'How do I apply?', icon: HelpCircle }
  ];

  return (
    <div className={`chatbot-float ${isVaultSphere ? 'theme-light' : ''}`}>
      <style>{`
        /* ── Floating Container ── */
        .chatbot-float {
          position: fixed;
          bottom: 30px;
          right: 30px;
          z-index: 1000;
          font-family: 'Inter', system-ui, sans-serif;
        }

        /* ── Trigger Button ── */
        .chatbot-trigger {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--cp, #2563eb) 0%, var(--cp-hover, #3b82f6) 100%);
          color: white;
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 8px 30px rgba(var(--cp-rgb, 37,99,235), 0.4);
          transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          position: relative;
        }
        .chatbot-trigger:hover {
          transform: scale(1.08) translateY(-2px);
          box-shadow: 0 12px 35px rgba(var(--cp-rgb, 37,99,235), 0.55);
        }
        .chatbot-trigger:active {
          transform: scale(0.95);
        }

        /* Ambient Ring Pulsing */
        .chatbot-trigger::before {
          content: '';
          position: absolute;
          inset: -4px;
          border-radius: 50%;
          border: 2px solid var(--cp, #2563eb);
          opacity: 0;
          animation: ringpulse 2s cubic-bezier(0.25, 0, 0, 1) infinite;
          pointer-events: none;
        }
        @keyframes ringpulse {
          0% { transform: scale(0.95); opacity: 0.8; }
          100% { transform: scale(1.25); opacity: 0; }
        }

        /* ── Tooltip ── */
        .chatbot-tooltip {
          position: absolute;
          right: 72px;
          top: 10px;
          background: rgba(15, 23, 42, 0.95);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 12px;
          padding: 8px 16px;
          color: white;
          font-size: 13px;
          font-weight: 600;
          white-space: nowrap;
          box-shadow: 0 10px 25px rgba(0,0,0,0.3);
          backdrop-filter: blur(10px);
          animation: tooltipFadeIn 0.4s ease forwards, tooltipFloat 3s ease-in-out infinite;
          pointer-events: none;
          z-index: 1001;
        }
        .chatbot-float.theme-light .chatbot-tooltip {
          background: #ffffff;
          border-color: rgba(37, 99, 235, 0.12);
          color: #0f172a;
          box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08);
        }
        @keyframes tooltipFadeIn {
          from { opacity: 0; transform: translateX(10px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes tooltipFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }

        /* ── Chat Window ── */
        .chatbot-window {
          position: fixed;
          bottom: 100px;
          right: 30px;
          width: 370px;
          height: 520px;
          max-height: calc(85vh - 120px);
          border-radius: 20px;
          border: 1px solid rgba(255, 255, 255, 0.06);
          background: rgba(13, 18, 33, 0.85);
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
          backdrop-filter: blur(30px);
          -webkit-backdrop-filter: blur(30px);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          z-index: 1002;
          animation: windowOpen 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          transform-origin: bottom right;
        }
        .chatbot-float.theme-light .chatbot-window {
          background: rgba(255, 255, 255, 0.95);
          border-color: rgba(37, 99, 235, 0.1);
          box-shadow: 0 20px 50px rgba(15, 23, 42, 0.1);
        }
        @keyframes windowOpen {
          from { opacity: 0; transform: scale(0.85) translateY(20px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }

        /* ── Header ── */
        .chatbot-header {
          padding: 16px 20px;
          background: linear-gradient(135deg, var(--cp, #2563eb) 0%, var(--cp-hover, #3b82f6) 100%);
          color: white;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .chatbot-header-info {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .chatbot-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.2);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          border: 1px solid rgba(255, 255, 255, 0.3);
        }
        .chatbot-header-titles h4 {
          margin: 0;
          font-size: 14.5px;
          font-weight: 700;
          letter-spacing: -0.2px;
        }
        .chatbot-header-titles span {
          font-size: 11px;
          opacity: 0.85;
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .chatbot-header-dot {
          width: 6px;
          height: 6px;
          background: #34d399;
          border-radius: 50%;
          display: inline-block;
          box-shadow: 0 0 6px #34d399;
        }
        .chatbot-header-actions {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .chatbot-header-btn {
          background: none;
          border: none;
          color: white;
          opacity: 0.8;
          cursor: pointer;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
        }
        .chatbot-header-btn:hover {
          opacity: 1;
          background: rgba(255, 255, 255, 0.15);
        }

        /* ── Messages Box ── */
        .chatbot-messages {
          flex: 1;
          overflow-y: auto;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .chatbot-msg-row {
          display: flex;
          flex-direction: column;
          width: 100%;
        }
        .chatbot-msg-row.bot {
          align-items: flex-start;
        }
        .chatbot-msg-row.user {
          align-items: flex-end;
        }
        .chatbot-bubble {
          max-width: 82%;
          padding: 10px 14px;
          border-radius: 16px;
          font-size: 13.5px;
          line-height: 1.5;
          word-break: break-word;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
          white-space: pre-line;
        }
        .chatbot-bubble.bot {
          background: rgba(255, 255, 255, 0.04);
          color: #f8fafc;
          border: 1px solid rgba(255, 255, 255, 0.06);
          border-bottom-left-radius: 4px;
        }
        .chatbot-float.theme-light .chatbot-bubble.bot {
          background: #f1f5f9;
          color: #0f172a;
          border-color: rgba(37, 99, 235, 0.06);
        }
        .chatbot-bubble.user {
          background: var(--cp, #2563eb);
          color: white;
          border-bottom-right-radius: 4px;
        }
        .chatbot-msg-time {
          font-size: 9.5px;
          color: var(--text-dark, #64748b);
          margin-top: 4px;
          margin-left: 4px;
          margin-right: 4px;
        }

        /* Links styling inside bot responses */
        .chatbot-bubble.bot a {
          color: var(--cp-hover, #3b82f6);
          text-decoration: underline;
          font-weight: 600;
        }
        .chatbot-float.theme-light .chatbot-bubble.bot a {
          color: var(--cp, #2563eb);
        }

        /* ── Suggestions Bar ── */
        .chatbot-suggestions-area {
          padding: 12px 16px;
          border-top: 1px solid rgba(255, 255, 255, 0.04);
          background: rgba(0,0,0,0.1);
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .chatbot-float.theme-light .chatbot-suggestions-area {
          border-top-color: rgba(15, 23, 42, 0.05);
          background: #f8fafc;
        }
        .chatbot-suggestions-title {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.8px;
          color: var(--text-dark, #64748b);
          margin-left: 2px;
          margin-bottom: 2px;
        }
        .chatbot-suggestions-list {
          display: flex;
          gap: 8px;
          overflow-x: auto;
          padding-bottom: 4px;
          scrollbar-width: none; /* Firefox */
        }
        .chatbot-suggestions-list::-webkit-scrollbar {
          display: none; /* Safari / Chrome */
        }
        .suggestion-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          background: rgba(var(--cp-rgb, 37,99,235), 0.08);
          border: 1px solid rgba(var(--cp-rgb, 37,99,235), 0.2);
          border-radius: 99px;
          font-size: 12px;
          font-weight: 600;
          color: var(--text-main, #f8fafc);
          cursor: pointer;
          transition: all 0.2s;
          white-space: nowrap;
        }
        .suggestion-btn:hover {
          background: rgba(var(--cp-rgb, 37,99,235), 0.18);
          border-color: rgba(var(--cp-rgb, 37,99,235), 0.35);
          transform: translateY(-1px);
        }

        /* ── Input Box ── */
        .chatbot-input-area {
          padding: 14px 18px;
          border-top: 1px solid rgba(255, 255, 255, 0.06);
          background: rgba(13, 18, 33, 0.95);
          display: flex;
          gap: 10px;
          align-items: center;
        }
        .chatbot-float.theme-light .chatbot-input-area {
          border-top-color: rgba(37, 99, 235, 0.08);
          background: #ffffff;
        }
        .chatbot-input {
          flex: 1;
          height: 38px;
          background: rgba(255, 255, 255, 0.03);
          border: 1.5px solid rgba(255, 255, 255, 0.08);
          border-radius: 12px;
          padding: 0 14px;
          color: white;
          font-family: inherit;
          font-size: 13.5px;
          font-weight: 500;
          outline: none;
          transition: all 0.2s;
        }
        .chatbot-float.theme-light .chatbot-input {
          background: #f8fafc;
          border-color: rgba(15, 23, 42, 0.08);
          color: #0f172a;
        }
        .chatbot-input:focus {
          border-color: var(--cp, #2563eb);
          background: rgba(0,0,0,0.2);
        }
        .chatbot-float.theme-light .chatbot-input:focus {
          background: #ffffff;
          box-shadow: 0 0 10px rgba(var(--cp-rgb), 0.1);
        }
        .chatbot-submit-btn {
          width: 38px;
          height: 38px;
          border-radius: 12px;
          background: var(--cp, #2563eb);
          color: white;
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
        }
        .chatbot-submit-btn:hover {
          background: var(--cp-hover, #3b82f6);
          transform: translateY(-1px);
        }
        .chatbot-submit-btn:disabled {
          background: rgba(255,255,255,0.05);
          color: rgba(255,255,255,0.3);
          cursor: not-allowed;
          transform: none;
        }
        .chatbot-float.theme-light .chatbot-submit-btn:disabled {
          background: #e2e8f0;
          color: #94a3b8;
        }

        /* ── Typing Indicator ── */
        .typing-indicator {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 8px 14px;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-radius: 16px;
          border-bottom-left-radius: 4px;
          align-self: flex-start;
          box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }
        .chatbot-float.theme-light .typing-indicator {
          background: #f1f5f9;
          border-color: rgba(37, 99, 235, 0.05);
        }
        .typing-dot {
          width: 6px;
          height: 6px;
          background: var(--text-muted, #94a3b8);
          border-radius: 50%;
          opacity: 0.6;
          animation: bot-typing 1.4s infinite;
        }
        .typing-dot:nth-child(2) { animation-delay: 0.2s; }
        .typing-dot:nth-child(3) { animation-delay: 0.4s; }

        @keyframes bot-typing {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
      `}</style>

      {/* ─── TOOLTIP ─── */}
      {showTooltip && (
        <div className="chatbot-tooltip">
          Chat with us! 🤖
        </div>
      )}

      {/* ─── TRIGGER BUTTON ─── */}
      <button 
        id="chatbot-toggle-btn"
        className="chatbot-trigger" 
        onClick={toggleChat}
        aria-label="Toggle AI Recruiter Assistant"
      >
        {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
      </button>

      {/* ─── CHAT WINDOW ─── */}
      {isOpen && (
        <div className="chatbot-window">
          {/* Header */}
          <div className="chatbot-header">
            <div className="chatbot-header-info">
              <div className="chatbot-avatar">
                <Bot size={20} />
              </div>
              <div className="chatbot-header-titles">
                <h4>{company.name} AI Agent</h4>
                <span><span className="chatbot-header-dot" /> Online</span>
              </div>
            </div>
            <div className="chatbot-header-actions">
              <button 
                id="chatbot-reset-btn"
                className="chatbot-header-btn" 
                onClick={clearChat} 
                title="Reset conversation"
              >
                <RefreshCw size={14} />
              </button>
              <button 
                id="chatbot-close-btn"
                className="chatbot-header-btn" 
                onClick={toggleChat} 
                title="Close chat"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="chatbot-messages">
            {messages.map((msg) => (
              <div key={msg.id} className={`chatbot-msg-row ${msg.sender}`}>
                <div 
                  className={`chatbot-bubble ${msg.sender}`}
                  dangerouslySetInnerHTML={{
                    __html: msg.text
                      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                      .replace(/\n/g, '<br />')
                  }}
                />
                <span className="chatbot-msg-time">{msg.timestamp}</span>
              </div>
            ))}

            {isTyping && (
              <div className="chatbot-msg-row bot">
                <div className="typing-indicator">
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Suggestions */}
          {!isTyping && (
            <div className="chatbot-suggestions-area">
              <span className="chatbot-suggestions-title">💡 Suggested Questions</span>
              <div className="chatbot-suggestions-list">
                {defaultSuggestions.map((sug, i) => {
                  const SugIcon = sug.icon;
                  return (
                    <button
                      key={i}
                      className="suggestion-btn"
                      onClick={() => handleSuggestionClick(sug.text)}
                    >
                      <SugIcon size={12} />
                      {sug.text}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Input Area */}
          <form className="chatbot-input-area" onSubmit={handleFormSubmit}>
            <input
              id="chatbot-message-input"
              type="text"
              className="chatbot-input"
              placeholder="Ask a question..."
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              disabled={isTyping}
              autoComplete="off"
            />
            <button
              id="chatbot-send-btn"
              type="submit"
              className="chatbot-submit-btn"
              disabled={!inputVal.trim() || isTyping}
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
