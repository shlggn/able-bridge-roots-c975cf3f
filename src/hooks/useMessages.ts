import * as React from "react"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"

export interface Conversation {
  id: string
  booking_id: string
  mentee_id: string
  mentor_id: string
  created_at: string
  other_name: string
  other_avatar: string | null
  service_title: string | null
  last_message: string | null
  last_message_at: string | null
  unread_count: number
}

export interface Message {
  id: string
  conversation_id: string
  sender_id: string
  content: string | null
  attachment_url: string | null
  attachment_name: string | null
  attachment_type: string | null
  is_system: boolean
  read_at: string | null
  created_at: string
}

export function useConversations() {
  const { user } = useAuth()
  const [conversations, setConversations] = React.useState<Conversation[]>([])
  const [loading, setLoading] = React.useState(true)

  const fetchConversations = React.useCallback(async () => {
    if (!user) return
    setLoading(true)
    const { data: convs } = await supabase
      .from("conversations")
      .select("*")
      .or(`mentee_id.eq.${user.id},mentor_id.eq.${user.id}`)
      .order("created_at", { ascending: false })

    if (!convs) { setLoading(false); return }

    const enriched: Conversation[] = []
    for (const c of convs) {
      const otherId = c.mentee_id === user.id ? c.mentor_id : c.mentee_id
      const { data: prof } = await supabase.from("profiles").select("full_name, avatar_url").eq("id", otherId).single()
      
      // Get service title from booking
      const { data: booking } = await supabase.from("bookings").select("service_id").eq("id", c.booking_id).single()
      let serviceTitle: string | null = null
      if (booking) {
        const { data: svc } = await supabase.from("services").select("title").eq("id", booking.service_id).single()
        serviceTitle = svc?.title || null
      }

      // Get last message
      const { data: lastMsg } = await supabase
        .from("messages")
        .select("content, created_at")
        .eq("conversation_id", c.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .single()

      // Count unread
      const { count } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .eq("conversation_id", c.id)
        .neq("sender_id", user.id)
        .is("read_at", null)

      enriched.push({
        id: c.id,
        booking_id: c.booking_id,
        mentee_id: c.mentee_id,
        mentor_id: c.mentor_id,
        created_at: c.created_at || "",
        other_name: prof?.full_name || "User",
        other_avatar: prof?.avatar_url || null,
        service_title: serviceTitle,
        last_message: lastMsg?.content || null,
        last_message_at: lastMsg?.created_at || null,
        unread_count: count || 0,
      })
    }

    // Sort: unread first, then by last message
    enriched.sort((a, b) => {
      if (a.unread_count > 0 && b.unread_count === 0) return -1
      if (b.unread_count > 0 && a.unread_count === 0) return 1
      const aTime = a.last_message_at || a.created_at
      const bTime = b.last_message_at || b.created_at
      return new Date(bTime).getTime() - new Date(aTime).getTime()
    })

    setConversations(enriched)
    setLoading(false)
  }, [user])

  React.useEffect(() => { fetchConversations() }, [fetchConversations])

  return { conversations, loading, refetch: fetchConversations }
}

export function useMessages(conversationId: string | null) {
  const { user } = useAuth()
  const [messages, setMessages] = React.useState<Message[]>([])
  const [loading, setLoading] = React.useState(false)

  const fetchMessages = React.useCallback(async () => {
    if (!conversationId || !user) return
    setLoading(true)
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })

    if (data) setMessages(data as Message[])
    setLoading(false)

    // Mark unread messages as read
    await supabase
      .from("messages")
      .update({ read_at: new Date().toISOString() })
      .eq("conversation_id", conversationId)
      .neq("sender_id", user.id)
      .is("read_at", null)
  }, [conversationId, user])

  React.useEffect(() => { fetchMessages() }, [fetchMessages])

  // Realtime subscription
  React.useEffect(() => {
    if (!conversationId) return
    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
      }, (payload) => {
        const newMsg = payload.new as Message
        setMessages(prev => [...prev, newMsg])
        // Mark as read if not ours
        if (user && newMsg.sender_id !== user.id) {
          supabase.from("messages").update({ read_at: new Date().toISOString() }).eq("id", newMsg.id)
        }
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [conversationId, user])

  const sendMessage = React.useCallback(async (content: string, attachment?: {
    url: string; name: string; type: string
  }) => {
    if (!conversationId || !user) return
    await supabase.from("messages").insert({
      conversation_id: conversationId,
      sender_id: user.id,
      content: content || null,
      attachment_url: attachment?.url || null,
      attachment_name: attachment?.name || null,
      attachment_type: attachment?.type || null,
    })
  }, [conversationId, user])

  return { messages, loading, sendMessage, refetch: fetchMessages }
}
