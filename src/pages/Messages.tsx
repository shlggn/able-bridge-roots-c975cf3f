import * as React from "react"
import { PageLayout } from "@/components/PageLayout"
import { EmptyState } from "@/components/EmptyState"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useConversations, useMessages, type Conversation } from "@/hooks/useMessages"
import { useAuth } from "@/contexts/AuthContext"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "sonner"
import { formatDistanceToNow, format } from "date-fns"
import { MessageSquare, Send, Paperclip, ArrowLeft, AlertTriangle, FileText, Image as ImageIcon } from "lucide-react"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocation } from "react-router-dom"

export default function Messages() {
  const { user } = useAuth()
  const isMobile = useIsMobile()
  const location = useLocation()
  const { conversations, loading: convsLoading, refetch: refetchConvs } = useConversations()
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const hasAutoSelected = React.useRef(false)

  // Auto-open or create conversation when navigating from Sessions
  React.useEffect(() => {
    const state = location.state as { bookingId?: string; peerId?: string } | null
    if (!state?.bookingId || !user || convsLoading || hasAutoSelected.current) return

    const existing = conversations.find(c => c.booking_id === state.bookingId)
    if (existing) {
      setSelectedId(existing.id)
      hasAutoSelected.current = true
      return
    }

    // Create conversation for this booking
    const createConv = async () => {
      const { data: booking } = await supabase
        .from("bookings")
        .select("mentee_id, mentor_id")
        .eq("id", state.bookingId!)
        .single()
      if (!booking) return

      const { data: newConv, error } = await supabase
        .from("conversations")
        .insert({
          booking_id: state.bookingId!,
          mentee_id: booking.mentee_id,
          mentor_id: booking.mentor_id,
        })
        .select()
        .single()

      if (newConv && !error) {
        await refetchConvs()
        setSelectedId(newConv.id)
      }
      hasAutoSelected.current = true
    }
    createConv()
  }, [location.state, user, conversations, convsLoading, refetchConvs])
  const selected = conversations.find(c => c.id === selectedId)
  const { messages, sendMessage } = useMessages(selectedId)
  const [input, setInput] = React.useState("")
  const [reportOpen, setReportOpen] = React.useState(false)
  const [reportReason, setReportReason] = React.useState("harassment")
  const [reportNotes, setReportNotes] = React.useState("")
  const messagesEndRef = React.useRef<HTMLDivElement>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const handleSend = async () => {
    if (!input.trim()) return
    await sendMessage(input.trim())
    setInput("")
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user || !selectedId) return
    if (file.size > 10 * 1024 * 1024) { toast.error("File must be under 10MB"); return }

    const ext = file.name.split(".").pop()
    const path = `${selectedId}/${crypto.randomUUID()}.${ext}`
    const { error } = await supabase.storage.from("message-attachments").upload(path, file)
    if (error) { toast.error("Upload failed"); return }

    const { data: urlData } = supabase.storage.from("message-attachments").getPublicUrl(path)
    const fileType = file.type.startsWith("image/") ? "image" : ext?.toLowerCase() === "pdf" ? "pdf" : "docx"
    await sendMessage("", { url: urlData.publicUrl, name: file.name, type: fileType })
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleReport = async () => {
    if (!user || !selectedId) return
    await supabase.from("moderation_reports").insert({
      reporter_id: user.id,
      conversation_id: selectedId,
      reason: reportReason,
      notes: reportNotes || null,
    })
    toast.success("Report submitted. We review all reports within 24 hours.")
    setReportOpen(false)
    setReportNotes("")
  }

  const showList = !isMobile || !selectedId
  const showThread = !isMobile || !!selectedId

  return (
    <PageLayout>
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold text-foreground mb-6">Messages</h1>
        <div className="flex rounded-xl border border-border bg-card overflow-hidden" style={{ height: "calc(100vh - 220px)" }}>
          {/* Conversation list */}
          {showList && (
            <div className={`${isMobile ? "w-full" : "w-80"} border-r border-border overflow-y-auto shrink-0`}>
              {convsLoading ? (
                <div className="p-4 space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />)}</div>
              ) : conversations.length === 0 ? (
                <div className="p-6 text-center">
                  <p className="text-sm text-muted-foreground">No messages yet. Messages appear here after you book a session.</p>
                </div>
              ) : (
                conversations.map(conv => (
                  <button
                    key={conv.id}
                    onClick={() => setSelectedId(conv.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/50 transition-colors ${
                      selectedId === conv.id ? "bg-secondary" : ""
                    }`}
                  >
                    <Avatar size="sm">
                      {conv.other_avatar ? <AvatarImage src={conv.other_avatar} alt="" /> : null}
                      <AvatarFallback>{conv.other_name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-foreground truncate">{conv.other_name}</p>
                        {conv.last_message_at && (
                          <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                            {formatDistanceToNow(new Date(conv.last_message_at), { addSuffix: true })}
                          </span>
                        )}
                      </div>
                      {conv.service_title && (
                        <p className="text-[10px] text-muted-foreground truncate">{conv.service_title}</p>
                      )}
                      {conv.last_message && (
                        <p className="text-xs text-muted-foreground truncate">{conv.last_message}</p>
                      )}
                    </div>
                    {conv.unread_count > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground px-1">
                        {conv.unread_count}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          )}

          {/* Thread */}
          {showThread && (
            <div className="flex-1 flex flex-col min-w-0">
              {!selectedId ? (
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-sm text-muted-foreground">Select a conversation</p>
                </div>
              ) : (
                <>
                  {/* Thread header */}
                  <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
                    {isMobile && (
                      <Button variant="ghost" size="sm" onClick={() => setSelectedId(null)}>
                        <ArrowLeft className="h-4 w-4" />
                      </Button>
                    )}
                    <Avatar size="sm">
                      {selected?.other_avatar ? <AvatarImage src={selected.other_avatar} alt="" /> : null}
                      <AvatarFallback>{selected?.other_name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{selected?.other_name}</p>
                      {selected?.service_title && (
                        <p className="text-[10px] text-muted-foreground">Session: {selected.service_title}</p>
                      )}
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setReportOpen(true)} aria-label="Report">
                      <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>

                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3" role="log" aria-label={`Message thread with ${selected?.other_name}`} aria-live="polite">
                    {messages.map(msg => {
                      const isOwn = msg.sender_id === user?.id
                      const isSystem = msg.is_system

                      if (isSystem) {
                        return (
                          <p key={msg.id} className="text-xs text-muted-foreground text-center italic py-1">
                            {msg.content}
                          </p>
                        )
                      }

                      return (
                        <div key={msg.id} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
                          <div className={`max-w-[75%] rounded-xl px-3 py-2 ${
                            isOwn
                              ? "bg-primary text-primary-foreground rounded-br-none"
                              : "bg-muted text-foreground rounded-bl-none"
                          }`}>
                            {msg.content && <p className="text-sm whitespace-pre-wrap">{msg.content}</p>}
                            {msg.attachment_url && (
                              <a
                                href={msg.attachment_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`flex items-center gap-2 mt-1 text-xs ${isOwn ? "text-primary-foreground/80" : "text-primary"} hover:underline`}
                              >
                                {msg.attachment_type === "image" ? <ImageIcon className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
                                {msg.attachment_name || "Attachment"}
                              </a>
                            )}
                            <span className="sr-only">{format(new Date(msg.created_at), "PPPp")}</span>
                            <p className={`text-[10px] mt-1 ${isOwn ? "text-primary-foreground/60" : "text-muted-foreground"}`}>
                              {format(new Date(msg.created_at), "h:mm a")}
                            </p>
                            {isOwn && msg.read_at && (
                              <p className={`text-[10px] ${isOwn ? "text-primary-foreground/50" : "text-muted-foreground"}`}>
                                Read
                              </p>
                            )}
                          </div>
                        </div>
                      )
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Input */}
                  <div className="border-t border-border p-3 flex items-end gap-2 shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      accept=".pdf,.docx,.png,.jpg,.jpeg"
                      onChange={handleFileUpload}
                    />
                    <Button variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()} aria-label="Attach file">
                      <Paperclip className="h-4 w-4" />
                    </Button>
                    <Textarea
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder={`Message ${selected?.other_name}...`}
                      aria-label={`Message ${selected?.other_name}`}
                      className="min-h-[40px] max-h-[120px] resize-none flex-1"
                      rows={1}
                    />
                    <Button size="sm" onClick={handleSend} disabled={!input.trim()} aria-label="Send message">
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Report dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report this conversation</DialogTitle>
          </DialogHeader>
          <Select value={reportReason} onValueChange={setReportReason}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="harassment">Harassment</SelectItem>
              <SelectItem value="inappropriate">Inappropriate content</SelectItem>
              <SelectItem value="spam">Spam</SelectItem>
              <SelectItem value="discrimination">Discrimination</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
          <Textarea
            value={reportNotes}
            onChange={e => setReportNotes(e.target.value)}
            placeholder="Additional details (optional)"
            className="min-h-[60px]"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setReportOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReport}>Submit Report</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageLayout>
  )
}
