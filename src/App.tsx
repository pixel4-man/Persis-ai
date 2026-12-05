import React, { useState, useEffect, useRef } from 'react';
import { Conversation, Message } from './types';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { SettingsModal } from './components/SettingsModal';
import { ErrorToast } from './components/ErrorToast';
import { ModelSelector, PersisModelId, PERSIS_MODELS } from './components/ModelSelector';
import { AdBanner } from './components/AdBanner';
import { AnimeMascot } from './components/AnimeMascot';
import { ChevronDown } from 'lucide-react';
import { auth, googleProvider, db } from './firebase';
import { signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { collection, doc, setDoc, deleteDoc, getDocs, query, orderBy } from 'firebase/firestore';

const STORAGE_KEY_CONV = 'persis_ai_conversations_v7';
const STORAGE_KEY_CURRENT = 'persis_ai_current_conv_v7';
const STORAGE_KEY_MODEL = 'persis_ai_selected_model_v7';
const STORAGE_KEY_INSTRUCTION = 'persis_ai_instruction_v7';

const LOGO_PATH = '/assets/aistudio/file_00000000818882119ac313309242e2e9_7c6a0e4f.png';

const DEFAULT_SYSTEM_INSTRUCTION = `You are Persis, an intelligent, helpful and friendly AI assistant. You can explain concepts, answer questions, write code, brainstorm ideas and help users solve problems. Give accurate, clear and useful answers. Match the user's language and communication style (supports English, Hindi, Hinglish, etc.).`;

export default function App() {
  const [user, setUser] = useState<User | null>(null);

  const [conversations, setConversations] = useState<Conversation[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CONV);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load conversations from storage', e);
    }
    return [];
  });

  const [currentConversationId, setCurrentConversationId] = useState<string | null>(() => {
    // Always start on welcome screen by default on fresh visit/session
    return null;
  });

  const [selectedModelId, setSelectedModelId] = useState<PersisModelId>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_MODEL) as PersisModelId;
    if (saved && PERSIS_MODELS[saved]) return saved;
    return 'persis-ride';
  });

  const [systemInstruction, setSystemInstruction] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEY_INSTRUCTION) || DEFAULT_SYSTEM_INSTRUCTION;
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isNearBottomRef = useRef(true);

  // Firebase Auth State Observer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        // Load chats from Firestore
        try {
          const q = query(collection(db, `users/${firebaseUser.uid}/chats`), orderBy('updatedAt', 'desc'));
          const snapshot = await getDocs(q);
          const cloudChats: Conversation[] = [];
          snapshot.forEach((docSnap) => {
            cloudChats.push(docSnap.data() as Conversation);
          });
          if (cloudChats.length > 0) {
            setConversations(cloudChats);
          }
        } catch (err) {
          console.error('Failed to load chats from Firestore:', err);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Google Sign In
  const handleGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error('Google Sign In error:', err);
      setErrorMessage(err.message || 'Failed to sign in with Google.');
    }
  };

  // Sign Out
  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err: any) {
      console.error('Sign Out error:', err);
    }
  };

  // Save conversation helper (LocalStorage + Firestore if authenticated)
  const saveConversations = async (updated: Conversation[]) => {
    setConversations(updated);
    try {
      localStorage.setItem(STORAGE_KEY_CONV, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save to localStorage', e);
    }

    if (auth.currentUser) {
      try {
        for (const conv of updated) {
          const chatRef = doc(db, `users/${auth.currentUser.uid}/chats`, conv.id);
          await setDoc(chatRef, conv, { merge: true });
        }
      } catch (err) {
        console.error('Failed to sync chat to Firestore:', err);
      }
    }
  };

  useEffect(() => {
    if (currentConversationId) {
      localStorage.setItem(STORAGE_KEY_CURRENT, currentConversationId);
    } else {
      localStorage.removeItem(STORAGE_KEY_CURRENT);
    }
  }, [currentConversationId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_MODEL, selectedModelId);
  }, [selectedModelId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_INSTRUCTION, systemInstruction);
  }, [systemInstruction]);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  const currentConversation = conversations.find((c) => c.id === currentConversationId);

  const handleScroll = () => {
    if (!messagesContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
    const distanceToBottom = scrollHeight - scrollTop - clientHeight;
    const nearBottom = distanceToBottom < 100;
    isNearBottomRef.current = nearBottom;
    setShowScrollBottom(!nearBottom);
  };

  useEffect(() => {
    if (isNearBottomRef.current) {
      scrollToBottom('smooth');
    } else {
      setShowScrollBottom(true);
    }
  }, [currentConversation?.messages, isLoading]);

  const handleNewChat = () => {
    setCurrentConversationId(null);
    setIsSidebarOpen(false);
    setShowScrollBottom(false);
  };

  const handleSelectConversation = (id: string) => {
    setCurrentConversationId(id);
    setIsSidebarOpen(false);
    setShowScrollBottom(false);
    setTimeout(() => scrollToBottom('auto'), 50);
  };

  const handleDeleteConversation = async (id: string) => {
    const updated = conversations.filter((c) => c.id !== id);
    await saveConversations(updated);
    if (currentConversationId === id) {
      setCurrentConversationId(null);
    }
    if (auth.currentUser) {
      try {
        await deleteDoc(doc(db, `users/${auth.currentUser.uid}/chats`, id));
      } catch (err) {
        console.error('Failed to delete chat from Firestore:', err);
      }
    }
  };

  const handleRenameConversation = async (id: string, newTitle: string) => {
    const updated = conversations.map((c) => (c.id === id ? { ...c, title: newTitle, updatedAt: Date.now() } : c));
    await saveConversations(updated);
  };

  const handleClearAll = async () => {
    if (window.confirm('Are you sure you want to delete all conversations?')) {
      if (auth.currentUser) {
        for (const c of conversations) {
          try {
            await deleteDoc(doc(db, `users/${auth.currentUser.uid}/chats`, c.id));
          } catch (e) {}
        }
      }
      await saveConversations([]);
      setCurrentConversationId(null);
    }
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
  };

  const handleSendMessage = async (text: string, modeOrMessages?: 'chat' | 'image' | Message[], dimensionsOrOverride?: { width: number; height: number } | Message[], overrideMessagesArg?: Message[]) => {
    if (!text.trim() || isLoading) return;

    let mode: 'chat' | 'image' = 'chat';
    let dimensions: { width: number; height: number } | undefined = undefined;
    let overrideMessages: Message[] | undefined = undefined;

    if (Array.isArray(modeOrMessages)) {
      overrideMessages = modeOrMessages;
    } else if (typeof modeOrMessages === 'string') {
      mode = modeOrMessages;
      if (Array.isArray(dimensionsOrOverride)) {
        overrideMessages = dimensionsOrOverride;
      } else if (dimensionsOrOverride && typeof dimensionsOrOverride === 'object') {
        dimensions = dimensionsOrOverride as any;
        overrideMessages = overrideMessagesArg;
      }
    }

    let activeConvId = currentConversationId;
    let updatedConversations = [...conversations];

    const userMessage: Message = {
      id: 'msg_' + Date.now() + '_user',
      role: 'user',
      content: mode === 'image' ? `Generate image: ${text.trim()}` : text.trim(),
      timestamp: Date.now(),
    };

    if (!activeConvId) {
      const newConvId = 'conv_' + Date.now();
      const generatedTitle = text.length > 30 ? text.substring(0, 30) + '...' : text;
      const newConv: Conversation = {
        id: newConvId,
        title: generatedTitle,
        messages: overrideMessages ? [...overrideMessages, userMessage] : [userMessage],
        createdAt: Date.now(),
        updatedAt: Date.now(),
        model: selectedModelId,
      };
      updatedConversations = [newConv, ...updatedConversations];
      activeConvId = newConvId;
      setCurrentConversationId(newConvId);
    } else {
      updatedConversations = updatedConversations.map((c) => {
        if (c.id === activeConvId) {
          return {
            ...c,
            messages: overrideMessages ? [...overrideMessages, userMessage] : [...c.messages, userMessage],
            updatedAt: Date.now(),
          };
        }
        return c;
      });
    }

    await saveConversations(updatedConversations);
    setIsLoading(true);
    setErrorMessage(null);
    isNearBottomRef.current = true;
    scrollToBottom('smooth');

    abortControllerRef.current = new AbortController();

    if (mode === 'image') {
      try {
        const imgRes = await fetch('/api/image/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: text.trim(),
            width: dimensions?.width || 1024,
            height: dimensions?.height || 1024,
          }),
          signal: abortControllerRef.current.signal,
        });

        if (!imgRes.ok) {
          const errData = await imgRes.json().catch(() => ({}));
          throw new Error(errData.error || `Image generation failed: ${imgRes.statusText}`);
        }

        const imgData = await imgRes.json() as any;
        const assistantMsgId = 'msg_' + Date.now() + '_assistant';
        const assistantMessage: Message = {
          id: assistantMsgId,
          role: 'assistant',
          content: `Here is your generated image for: "${text.trim()}"`,
          timestamp: Date.now(),
          imageUrl: imgData.image,
          imagePrompt: text.trim(),
        };

        setConversations((prev) => {
          const updated = prev.map((c) => {
            if (c.id === activeConvId) {
              return {
                ...c,
                messages: [...c.messages, assistantMessage],
                updatedAt: Date.now(),
              };
            }
            return c;
          });
          saveConversations(updated);
          return updated;
        });
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.error('Image generation error:', err);
          setErrorMessage(err.message || 'Failed to generate image.');
        }
      } finally {
        setIsLoading(false);
        abortControllerRef.current = null;
      }
      return;
    }

    const targetConv = updatedConversations.find((c) => c.id === activeConvId) || {
      messages: [userMessage],
    };
    const allMessagesForApi = targetConv.messages;
    const modelConfig = PERSIS_MODELS[selectedModelId];
    const instruction = systemInstruction !== DEFAULT_SYSTEM_INSTRUCTION ? systemInstruction : modelConfig.systemInstruction;

    abortControllerRef.current = new AbortController();

    try {
      let response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: allMessagesForApi.map((m) => ({ role: m.role, content: m.content })),
          modelId: selectedModelId,
          systemInstruction: instruction,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.statusText}`);
      }

      if (!response.body) {
        throw new Error('Response body is missing');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedText = '';
      let assistantMsgId: string | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunkText = decoder.decode(value, { stream: true });
        const lines = chunkText.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6).trim();
            if (dataStr === '[DONE]') break;
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.error) {
                throw new Error(parsed.error);
              }
              if (parsed.text) {
                accumulatedText += parsed.text;

                setConversations((prev) => {
                  return prev.map((c) => {
                    if (c.id === activeConvId) {
                      if (!assistantMsgId) {
                        assistantMsgId = 'msg_' + Date.now() + '_assistant';
                        const newAssistantMsg: Message = {
                          id: assistantMsgId,
                          role: 'assistant',
                          content: accumulatedText,
                          timestamp: Date.now(),
                        };
                        return {
                          ...c,
                          messages: [...c.messages, newAssistantMsg],
                        };
                      } else {
                        return {
                          ...c,
                          messages: c.messages.map((m) =>
                            m.id === assistantMsgId ? { ...m, content: accumulatedText } : m
                          ),
                        };
                      }
                    }
                    return c;
                  });
                });
              }
            } catch (e: any) {
              if (e.message && e.message.includes('Server error')) {
                throw e;
              }
            }
          }
        }
      }

      if (!accumulatedText.trim()) {
        const fallbackRes = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: allMessagesForApi.map((m) => ({ role: m.role, content: m.content })),
            modelId: selectedModelId,
            systemInstruction: instruction,
          }),
        });
        const fallbackData = await fallbackRes.json();
        if (fallbackData.error) {
          throw new Error(fallbackData.error);
        }
        if (fallbackData.text) {
          accumulatedText = fallbackData.text;
          const fallbackAssistantMsgId = 'msg_' + Date.now() + '_assistant';
          const newAssistantMsg: Message = {
            id: fallbackAssistantMsgId,
            role: 'assistant',
            content: accumulatedText,
            timestamp: Date.now(),
          };
          setConversations((prev) => {
            const updated = prev.map((c) => (c.id === activeConvId ? { ...c, messages: [...c.messages, newAssistantMsg] } : c));
            saveConversations(updated);
            return updated;
          });
        }
      } else {
        // Save final accumulated conversation state
        setConversations((prev) => {
          saveConversations(prev);
          return prev;
        });
      }

      if (!accumulatedText.trim()) {
        throw new Error('Received empty response. Please check provider status in settings.');
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.log('Generation aborted by user.');
      } else {
        console.error('Chat error:', error);
        setErrorMessage(error.message || 'Failed to get response from AI provider.');
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleRegenerate = async () => {
    if (!currentConversation || isLoading || currentConversation.messages.length < 2) return;

    const msgs = [...currentConversation.messages];
    if (msgs[msgs.length - 1].role === 'assistant') {
      msgs.pop();
    }
    const lastUserMsg = msgs[msgs.length - 1];
    if (!lastUserMsg || lastUserMsg.role !== 'user') return;

    msgs.pop();
    await handleSendMessage(lastUserMsg.content, msgs);
  };

  const handleEditAndResend = async (newContent: string, messageIdToReplace?: string) => {
    if (!currentConversation || isLoading) return;

    const msgs = [...currentConversation.messages];
    const userMsgIdx = msgs.findIndex((m) => m.content === messageIdToReplace || m.role === 'user');
    const trimmedMsgs = userMsgIdx !== -1 ? msgs.slice(0, userMsgIdx) : [];

    await handleSendMessage(newContent, trimmedMsgs);
  };

  const [prefilledPrompt, setPrefilledPrompt] = useState<string>('');

  const showWelcome = !currentConversation || currentConversation.messages.length === 0;

  return (
    <div className="flex h-[100dvh] h-screen w-[100vw] w-full overflow-hidden bg-gradient-to-br from-[#E8B8C9] via-[#F4DCCB] to-[#E9B9A7] text-white relative box-border" style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      {/* Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
        conversations={conversations}
        currentConversationId={currentConversationId}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        onDeleteConversation={handleDeleteConversation}
        onRenameConversation={handleRenameConversation}
        onClearAll={handleClearAll}
        onOpenSettings={() => setIsSettingsOpen(true)}
        user={user}
        onSignIn={handleGoogleSignIn}
        onSignOut={handleSignOut}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative min-w-0">
        <Header
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onNewChat={handleNewChat}
        />

        {/* ChatGPT-style Independent Scrolling Container */}
        <main
          ref={messagesContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto min-h-0 flex flex-col relative focus:outline-none"
        >
          {showWelcome ? (
            <WelcomeScreen onSelectSuggestion={(prompt) => setPrefilledPrompt(prompt)} />
          ) : (
            <div className="flex-1 max-w-4xl w-full mx-auto py-6 space-y-4 px-2 pb-16">
              <AnimeMascot variant="chat" />
              {currentConversation.messages.map((msg, index) => {
                const isLatestAssistant =
                  msg.role === 'assistant' &&
                  index === currentConversation.messages.length - 1;
                const isCompletedAssistant =
                  msg.role === 'assistant' && (!isLatestAssistant || !isLoading);

                return (
                  <React.Fragment key={msg.id}>
                    <ChatMessage
                      message={msg}
                      onRegenerate={handleRegenerate}
                      onEditAndResend={(newContent) => handleEditAndResend(newContent, msg.content)}
                      isLatestAssistantMessage={isLatestAssistant}
                    />
                    {isCompletedAssistant && <AdBanner />}
                  </React.Fragment>
                );
              })}

              {isLoading && (
                <div className="flex items-center gap-3 px-6 py-3 text-white text-xs font-bold animate-pulse">
                  <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-white shadow-lg shrink-0">
                    <img src={LOGO_PATH} alt="Persis AI" className="w-full h-full object-cover" />
                  </div>
                  <span className="text-readable">Persis is thinking...</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </main>

        {/* Floating Scroll to Bottom Button */}
        {showScrollBottom && !showWelcome && (
          <div className="absolute bottom-24 right-6 z-20">
            <button
              onClick={() => {
                isNearBottomRef.current = true;
                scrollToBottom('smooth');
                setShowScrollBottom(false);
              }}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-r from-[#C48CB3]/90 to-[#E9B9A7]/90 hover:from-[#C48CB3] hover:to-[#E9B9A7] border-2 border-white shadow-xl text-white transition-all hover:scale-110 cursor-pointer animate-bounce-short"
              title="Scroll to bottom"
            >
              <ChevronDown className="w-5 h-5 text-white stroke-[2.5]" />
            </button>
          </div>
        )}

        {/* Model Selector & Fixed Input at Bottom */}
        <div className="shrink-0 z-30 bg-gradient-to-t from-[#E9B9A7] via-[#E9B9A7]/95 to-transparent pt-2 pb-3 px-2 shadow-inner">
          <ModelSelector
            selectedModelId={selectedModelId}
            onSelectModel={setSelectedModelId}
          />
          <ChatInput
            onSend={handleSendMessage}
            onStop={handleStopGeneration}
            isLoading={isLoading}
            prefilledPrompt={prefilledPrompt}
            selectedModelId={selectedModelId}
            onSelectModel={setSelectedModelId}
          />
        </div>
      </div>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        systemInstruction={systemInstruction}
        onSaveSystemInstruction={setSystemInstruction}
      />

      {/* Error Toast */}
      <ErrorToast
        message={errorMessage}
        onClose={() => setErrorMessage(null)}
        onRetry={currentConversation && currentConversation.messages.length > 0 ? handleRegenerate : undefined}
      />
    </div>
  );
}
