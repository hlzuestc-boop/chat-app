import { useChat } from '../hooks/useChat';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import styles from './ChatWindow.module.css';

export default function ChatWindow() {
  const { messages, isTyping, sendMessage } = useChat();

  return (
    <div className={styles.chatWindow}>
      <header className={styles.header}>
        <div className={styles.avatar} />
        <div className={styles.headerInfo}>
          <h1 className={styles.title}>聊天助手</h1>
          <span className={styles.status}>
            {isTyping ? '正在输入...' : '在线'}
          </span>
        </div>
      </header>

      <MessageList messages={messages} isTyping={isTyping} />

      <MessageInput onSend={sendMessage} />
    </div>
  );
}
