import { useEffect, useRef, useState } from 'react';

const STARTER_MESSAGES = [
  { from: 'you', text: 'What was my biggest running month this year?' },
  { from: 'ai', text: 'July: 186 km over 19 runs, 22% more than June. Your longest run was 24.1 km on July 13.' },
];

function AssistantCard() {
  const [messages, setMessages] = useState(STARTER_MESSAGES);
  const [question, setQuestion] = useState('');
  const listRef = useRef(null);

  // Whenever the messages change, scroll the list to the newest one
  useEffect(() => {
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page
    const text = question.trim();
    if (!text) return;
    setMessages([
      ...messages,
      { from: 'you', text: text },
      { from: 'ai', text: "I'll be able to answer that once I'm connected to your data." },
    ]);
    setQuestion('');
  }

  return (
    <div className="card assistant">
      <h2>Ask your data</h2>

      <div className="messages" ref={listRef}>
        {messages.map((message, index) => (
          <div key={index} className={message.from === 'you' ? 'bubble you' : 'bubble ai'}>
            {message.text}
          </div>
        ))}
      </div>

      <form className="ask" onSubmit={handleSubmit}>
        <label htmlFor="ask-input" className="sr-only">
          Ask about your activities
        </label>
        <input
          id="ask-input"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask about your activities…"
        />
        <button type="submit" aria-label="Send">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </form>
    </div>
  );
}

export default AssistantCard;