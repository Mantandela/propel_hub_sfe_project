import { useState, useEffect, useCallback, useRef } from 'react';
import { CalendarPlus } from 'lucide-react';
import { supabase } from '../utils/supabaseClient';
import ScheduleTourModal from '../components/ScheduleTourModal';

export default function MessagesView({ currentUserId, userRole, openChatRequest, onTourScheduled }) {
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null); // { partnerId, listingId }
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeListingTitle, setActiveListingTitle] = useState(null);
  const [showScheduleTour, setShowScheduleTour] = useState(false);
  // { [user_id]: { user_name, email } } -- resolves partner IDs to display
  // names everywhere in this view, regardless of how the chat was opened
  // (clicked from the sidebar, "Contact Agent", or the name search below).
  const [partnerProfiles, setPartnerProfiles] = useState({});

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nameQuery, setNameQuery] = useState('');
  const [nameResults, setNameResults] = useState([]);
  const [searchingNames, setSearchingNames] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState(null);
  const [newChatListingId, setNewChatListingId] = useState('');
  const [modalError, setModalError] = useState('');

  const messagesEndRef = useRef(null);

  const getPartnerLabel = (partnerId) => {
    const profile = partnerProfiles[partnerId];
    return profile?.user_name || profile?.email || 'Loading...';
  };

  // Guards against showing a message twice: once from the optimistic append
  // in handleSendMessage, and again if a Realtime INSERT event for the same
  // row also arrives (Realtime replication may or may not be enabled for
  // this table, so both paths need to be safe on their own).
  const appendMessageIfNew = (message) => {
    setMessages((prev) => (prev.some((m) => m.message_id === message.message_id) ? prev : [...prev, message]));
  };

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

    const partnerIds = conversationList.map((c) => c.partnerId);
    if (partnerIds.length > 0) {
      const { data: profiles } = await supabase.from('users').select('user_id, user_name, email').in('user_id', partnerIds);
      if (profiles) {
        setPartnerProfiles((prev) => {
          const merged = { ...prev };
          profiles.forEach((p) => {
            merged[p.user_id] = p;
          });
          return merged;
        });
      }
    }

    // Functional form is required here: this runs after an await, so a
    // closed-over `activeChat` would be stale and could clobber a chat that
    // was prefilled (e.g. by "Contact Agent") while this fetch was in flight.
    if (conversationList.length > 0) {
      setActiveChat((current) => current || conversationList[0]);
    }
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: load inbox on mount / when the user changes
    if (currentUserId) fetchInbox();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserId]);

  // Lets a parent (e.g. "Contact Agent" on a listing card) jump straight
  // into a conversation with a specific owner about a specific listing,
  // instead of requiring the user to know that person's email.
  useEffect(() => {
    if (openChatRequest?.partnerId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: parent is requesting a specific chat be opened
      setActiveChat({ partnerId: openChatRequest.partnerId, listingId: openChatRequest.listingId || null });
    }
  }, [openChatRequest]);

  const fetchChatThread = useCallback(async () => {
    if (!activeChat || !currentUserId) return;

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
  }, [activeChat, currentUserId]);

  useEffect(() => {
    const partnerId = activeChat?.partnerId;
    if (!partnerId) return;

    let cancelled = false;
    supabase
      .from('users')
      .select('user_id, user_name, email')
      .eq('user_id', partnerId)
      .single()
      .then(({ data }) => {
        if (!cancelled && data) {
          setPartnerProfiles((prev) => ({ ...prev, [data.user_id]: data }));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeChat?.partnerId]);

  useEffect(() => {
    if (!activeChat?.listingId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: clear stale title when switching to a listing-less chat
      setActiveListingTitle(null);
      return;
    }

    let cancelled = false;
    supabase
      .from('listings')
      .select('title')
      .eq('listing_id', activeChat.listingId)
      .single()
      .then(({ data }) => {
        if (!cancelled) setActiveListingTitle(data?.title || null);
      });

    return () => {
      cancelled = true;
    };
  }, [activeChat?.listingId]);

  useEffect(() => {
    if (!activeChat || !currentUserId) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: load thread on mount / when the active chat changes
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
            appendMessageIfNew(newMsg);
            fetchInbox();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(chatChannel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChat, currentUserId, fetchChatThread]);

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

    const { data, error } = await supabase.from('messages').insert([messagePayload]).select();

    if (error) {
      console.error('Failed to insert message:', error.message);
      return;
    }

    setNewMessage('');

    // Show it immediately rather than waiting on the Realtime subscription --
    // Realtime replication isn't guaranteed to be enabled for this table, and
    // even when it is, there's no reason to wait on a round trip just to see
    // the message we ourselves just sent.
    if (data?.[0]) {
      appendMessageIfNew(data[0]);
    }

    fetchInbox();
  };

  // Live search-as-you-type by name, rather than requiring an exact email
  // match. Returns real candidates to pick from instead of a text field that
  // silently fails on a typo or a duplicate name.
  const handleNameQueryChange = async (e) => {
    const value = e.target.value;
    setNameQuery(value);
    setSelectedRecipient(null);
    setModalError('');

    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setNameResults([]);
      return;
    }

    setSearchingNames(true);
    const { data, error } = await supabase
      .from('users')
      .select('user_id, user_name, email, role')
      .ilike('user_name', `%${trimmed}%`)
      .neq('user_id', currentUserId)
      .limit(6);
    setSearchingNames(false);

    if (!error) setNameResults(data || []);
  };

  const handlePickRecipient = (user) => {
    setSelectedRecipient(user);
    setNameQuery(user.user_name);
    setNameResults([]);
  };

  const handleStartConversation = (e) => {
    e.preventDefault();
    setModalError('');

    if (!selectedRecipient) {
      setModalError('Please search for and select a recipient from the list.');
      return;
    }

    setPartnerProfiles((prev) => ({ ...prev, [selectedRecipient.user_id]: selectedRecipient }));
    setActiveChat({
      partnerId: selectedRecipient.user_id,
      listingId: newChatListingId.trim() || null,
    });

    setNameQuery('');
    setNameResults([]);
    setSelectedRecipient(null);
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
                <div className="font-semibold text-sm text-slate-700 truncate">{getPartnerLabel(chat.partnerId)}</div>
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
            <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="font-semibold text-slate-800 min-w-0">
                <div className="truncate">Conversation with: {getPartnerLabel(activeChat.partnerId)}</div>
                {activeChat.listingId && (
                  <span className="block text-xs text-slate-500 font-normal mt-0.5 truncate">
                    Regarding: {activeListingTitle || `Unit ${activeChat.listingId.slice(0, 8)}...`}
                  </span>
                )}
              </div>
              {userRole === 'tenant' && activeChat.listingId && (
                <button
                  onClick={() => setShowScheduleTour(true)}
                  className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-2 rounded-lg transition-all shrink-0"
                >
                  <CalendarPlus className="w-3.5 h-3.5" /> Schedule Tour
                </button>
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
                  setNameQuery('');
                  setNameResults([]);
                  setSelectedRecipient(null);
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

            <form onSubmit={handleStartConversation} className="flex flex-col gap-3.5">
              <div className="relative">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Recipient Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Start typing a tenant or landlord's name..."
                  value={nameQuery}
                  onChange={handleNameQueryChange}
                  autoComplete="off"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:ring-1 focus:ring-blue-500"
                />

                {nameQuery.trim().length >= 2 && !selectedRecipient && (
                  <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {searchingNames ? (
                      <div className="p-3 text-xs text-slate-400">Searching...</div>
                    ) : nameResults.length === 0 ? (
                      <div className="p-3 text-xs text-slate-400">No matching users found.</div>
                    ) : (
                      nameResults.map((user) => (
                        <button
                          type="button"
                          key={user.user_id}
                          onClick={() => handlePickRecipient(user)}
                          className="w-full text-left px-3 py-2.5 hover:bg-slate-50 border-b border-slate-50 last:border-b-0"
                        >
                          <div className="text-sm font-semibold text-slate-800">{user.user_name}</div>
                          <div className="text-[11px] text-slate-400 capitalize">{user.role}</div>
                        </button>
                      ))
                    )}
                  </div>
                )}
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
                disabled={!selectedRecipient}
                className="py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-sm font-semibold transition-colors mt-1.5"
              >
                Go to Conversation Thread
              </button>
            </form>
          </div>
        </div>
      )}

      {userRole === 'tenant' && activeChat?.listingId && (
        <ScheduleTourModal
          open={showScheduleTour}
          onClose={() => setShowScheduleTour(false)}
          tenantId={currentUserId}
          landlordId={activeChat.partnerId}
          listingId={activeChat.listingId}
          listingTitle={activeListingTitle}
          onScheduled={() => {
            fetchChatThread();
            fetchInbox();
            onTourScheduled?.();
          }}
        />
      )}
    </div>
  );
}