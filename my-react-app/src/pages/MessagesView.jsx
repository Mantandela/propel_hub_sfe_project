import { useState, useEffect, useRef } from 'react';
import { supabase } from '../utils/supabaseClient';

export default function MessagesView({ currentUserId }) {
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null); // { partnerId, listingId, partnerEmail }
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newChatEmail, setNewChatEmail] = useState('');
  const [newChatListingId, setNewChatListingId] = useState('');
  const [modalError, setModalError] = useState('');

  const messagesEndRef = useRef(null);

  const fetchInbox = async () => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .or(`sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching inbox:', error.message);
      setLoading(false);
      return;
    }

    const chatGroups = {};
    data.forEach((msg) => {
      const partnerId = msg.sender_id === currentUserId ? msg.receiver_id : msg.sender_id;
      if (!chatGroups[partnerId]) {
        chatGroups[partnerId] = {
          partnerId,
          listingId: msg.listing_id,
          lastMessage: msg.message_text,
          timestamp: msg.created_at,
        };
      }
    });

    const conversationList = Object.values(chatGroups);
    setConversations(conversationList);

    if (conversationList.length > 0 && !activeChat) {
      setActiveChat(conversationList[0]);
    }
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: load inbox on mount / when the user changes
    if (currentUserId) fetchInbox();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserId]);

  useEffect(() => {
    if (!activeChat || !currentUserId) return;

    const fetchChatThread = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(
          `and(sender_id.eq.${currentUserId},receiver_id.eq.${activeChat.partnerId}),and(sender_id.eq.${activeChat.partnerId},receiver_id.eq.${currentUserId})`
        )
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error loading thread:', error.message);
      } else {
        setMessages(data);
      }
    };

    fetchChatThread();

    const chatChannel = supabase
      .channel(`realtime-chat-${activeChat.partnerId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const newMsg = payload.new;
          const isBelongingToCurrentThread =
            (newMsg.sender_id === currentUserId && newMsg.receiver_id === activeChat.partnerId) ||
            (newMsg.sender_id === activeChat.partnerId && newMsg.receiver_id === currentUserId);

          if (isBelongingToCurrentThread) {
            setMessages((prev) => [...prev, newMsg]);
            fetchInbox();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(chatChannel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChat, currentUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat) return;

    const messagePayload = {
      sender_id: currentUserId,
      receiver_id: activeChat.partnerId,
      listing_id: activeChat.listingId || null,
      message_text: newMessage.trim(),
      is_read: false,
    };

    const { error } = await supabase.from('messages').insert([messagePayload]);

    if (error) {
      console.error('Failed to insert message:', error.message);
      return;
    }

    setNewMessage('');

    const alreadyExists = conversations.some((c) => c.partnerId === activeChat.partnerId);
    if (!alreadyExists) {
      setConversations((prev) => [
        {
          partnerId: activeChat.partnerId,
          listingId: activeChat.listingId,
          lastMessage: newMessage.trim(),
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);
    }
  };

  // Resolve the target user's ID from their email via the users table.
  // NOTE: the primary key column on public.users is `user_id`, not `id`.
  const handleSelectRecipientByEmail = async (e) => {
    e.preventDefault();
    setModalError('');

    const targetEmail = newChatEmail.trim().toLowerCase();

    if (!targetEmail) {
      setModalError('Please enter a recipient email address.');
      return;
    }

    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('user_id')
      .eq('email', targetEmail)
      .single();

    if (userError || !userData) {
      setModalError('No user account discovered matching that email address.');
      return;
    }

    if (userData.user_id === currentUserId) {
      setModalError('You cannot open a thread with yourself.');
      return;
    }

    setActiveChat({
      partnerId: userData.user_id,
      partnerEmail: targetEmail,
      listingId: newChatListingId.trim() || null,
    });

    setNewChatEmail('');
    setNewChatListingId('');
    setIsModalOpen(false);
  };

  const displayedConversations =
    !activeChat || conversations.some((c) => c.partnerId === activeChat.partnerId)
      ? conversations
      : [activeChat, ...conversations];

  if (loading) {
    return <div className="p-5 text-slate-500 text-sm">Loading inbox messages...</div>;
  }

  return (
    <div className="flex h-[80vh] border border-slate-200 rounded-xl overflow-hidden bg-white font-sans">
      {/* Sidebar */}
      <div className="w-[30%] border-r border-slate-200 bg-slate-50 overflow-y-auto flex flex-col">
        <div className="p-4 border-b border-slate-200 font-bold text-slate-800 flex justify-between items-center">
          <span>Inboxes</span>
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-blue-600 text-white rounded-md w-8 h-8 flex items-center justify-center text-lg font-bold hover:bg-blue-700 transition-colors"
          >
            +
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {displayedConversations.length === 0 ? (
            <div className="p-4 text-xs text-slate-400">No conversations found.</div>
          ) : (
            displayedConversations.map((chat) => (
              <div
                key={chat.partnerId}
                onClick={() => setActiveChat(chat)}
                className={`p-4 border-b border-slate-100 cursor-pointer transition-colors ${
                  activeChat?.partnerId === chat.partnerId ? 'bg-slate-200' : 'hover:bg-slate-100'
                }`}
              >
                <div className="font-semibold text-sm text-slate-700">
                  {chat.partnerEmail ? chat.partnerEmail : `User ID: ${chat.partnerId.substring(0, 8)}...`}
                </div>
                <div className="text-xs text-slate-500 truncate mt-1">
                  {chat.lastMessage || <span className="italic text-slate-400">Empty conversation...</span>}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main chat area */}
      <div className="w-[70%] flex flex-col bg-slate-100">
        {activeChat ? (
          <>
            <div className="p-4 bg-white border-b border-slate-200 font-semibold text-slate-800">
              Conversation with: {activeChat.partnerEmail || activeChat.partnerId}
              {activeChat.listingId && (
                <span className="block text-xs text-slate-500 font-normal mt-0.5">
                  Regarding Unit ID: {activeChat.listingId}
                </span>
              )}
            </div>

            <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3">
              {messages.length === 0 ? (
                <div className="flex flex-1 justify-center items-center text-slate-400 text-sm">
                  This is the beginning of your chat history. Type a message below to send.
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.sender_id === currentUserId;
                  return (
                    <div
                      key={msg.message_id || msg.id}
                      className={`px-3.5 py-2.5 rounded-xl max-w-[65%] shadow-sm ${
                        isMe ? 'self-end bg-blue-600 text-white' : 'self-start bg-white text-slate-800'
                      }`}
                    >
                      <div className="text-sm">{msg.message_text}</div>
                      <div className="text-[10px] opacity-70 text-right mt-1">
                        {msg.created_at
                          ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          : 'Sending...'}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-slate-200 flex gap-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message here..."
                className="flex-1 px-3 py-2.5 border border-slate-300 rounded-md outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-slate-800 text-white rounded-md font-semibold hover:bg-slate-900 transition-colors"
              >
                Send
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 justify-center items-center text-slate-500 text-sm">
            Select an active inbox layout or click + above to start a conversation.
          </div>
        )}
      </div>

      {/* New conversation modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-100 p-6 shadow-xl border border-slate-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900">Start New Conversation</h3>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setModalError('');
                }}
                className="text-slate-400 hover:text-slate-700 text-lg"
              >
                ✕
              </button>
            </div>

            {modalError && (
              <div className="p-2.5 bg-red-50 border border-red-300 text-red-700 rounded-md text-xs mb-3">
                ⚠️ {modalError}
              </div>
            )}

            <form onSubmit={handleSelectRecipientByEmail} className="flex flex-col gap-3.5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Recipient User Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="Enter tenant or landlord email address..."
                  value={newChatEmail}
                  onChange={(e) => setNewChatEmail(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Listing Reference ID (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Paste specific Property Unit ID..."
                  value={newChatListingId}
                  onChange={(e) => setNewChatListingId(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                className="py-3 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors mt-1.5"
              >
                Go to Conversation Thread
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}