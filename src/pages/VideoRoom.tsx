import * as React from "react"
import { useParams, useNavigate } from "react-router-dom"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { differenceInMinutes, format } from "date-fns"
import {
  Mic, MicOff, Camera, CameraOff, Monitor, Subtitles,
  FileText, PhoneOff, Loader2, Clock
} from "lucide-react"

type RoomState = "loading" | "countdown" | "lobby" | "in-room" | "ended" | "external"

export default function VideoRoom() {
  const { bookingId } = useParams<{ bookingId: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [state, setState] = React.useState<RoomState>("loading")
  const [booking, setBooking] = React.useState<any>(null)
  const [otherName, setOtherName] = React.useState("Participant")
  const [countdown, setCountdown] = React.useState("")
  const [micOn, setMicOn] = React.useState(true)
  const [camOn, setCamOn] = React.useState(true)
  const [captionsOn, setCaptionsOn] = React.useState(false)
  const [notesOpen, setNotesOpen] = React.useState(false)
  const [leaveConfirm, setLeaveConfirm] = React.useState(false)
  const [caption, setCaption] = React.useState("")
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const recognitionRef = React.useRef<any>(null)

  // Load booking
  React.useEffect(() => {
    if (!bookingId || !user) return
    async function load() {
      const { data: b } = await supabase.from("bookings").select("*").eq("id", bookingId).single()
      if (!b) { navigate("/sessions"); return }
      setBooking(b)

      const otherId = b.mentee_id === user!.id ? b.mentor_id : b.mentee_id
      const { data: prof } = await supabase.from("profiles").select("full_name").eq("id", otherId).single()
      setOtherName(prof?.full_name || "Participant")

      // Check for custom video link
      const { data: svc } = await supabase.from("services").select("custom_video_link").eq("id", b.service_id).single()
      if (svc?.custom_video_link) {
        setState("external")
        return
      }

      // Check if we can join (15 min before)
      if (b.scheduled_at) {
        const mins = differenceInMinutes(new Date(b.scheduled_at), new Date())
        if (mins > 15) { setState("countdown"); return }
      }
      setState("lobby")
    }
    load()
  }, [bookingId, user, navigate])

  // Countdown timer
  React.useEffect(() => {
    if (state !== "countdown" || !booking?.scheduled_at) return
    const interval = setInterval(() => {
      const mins = differenceInMinutes(new Date(booking.scheduled_at), new Date())
      if (mins <= 15) { setState("lobby"); return }
      const h = Math.floor(mins / 60)
      const m = mins % 60
      setCountdown(h > 0 ? `${h}h ${m}m` : `${m}m`)
    }, 1000)
    return () => clearInterval(interval)
  }, [state, booking])

  // Camera preview in lobby
  React.useEffect(() => {
    if (state !== "lobby") return
    navigator.mediaDevices.getUserMedia({ video: true, audio: true }).then(stream => {
      if (videoRef.current) videoRef.current.srcObject = stream
    }).catch(() => {})
    return () => {
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop())
      }
    }
  }, [state])

  // Web Speech API for captions
  React.useEffect(() => {
    if (!captionsOn || state !== "in-room") { setCaption(""); return }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) return
    const recognition = new SR()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onresult = (event: any) => {
      let text = ""
      for (let i = event.resultIndex; i < event.results.length; i++) {
        text += event.results[i][0].transcript
      }
      setCaption(text)
    }
    recognition.start()
    recognitionRef.current = recognition
    return () => { recognition.stop() }
  }, [captionsOn, state])

  const joinRoom = () => setState("in-room")
  const leaveRoom = () => {
    setState("ended")
    if (recognitionRef.current) recognitionRef.current.stop()
  }

  // External link
  if (state === "external") {
    const svcLink = booking?.video_room_url || ""
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-2xl font-bold text-foreground">Join Your Session</h1>
          <p className="text-muted-foreground">This session uses an external video platform.</p>
          <a href={svcLink} target="_blank" rel="noopener noreferrer">
            <Button variant="primary" size="lg" aria-label="Join session (opens in new tab)">
              Join Session ↗
            </Button>
          </a>
          <Button variant="ghost" onClick={() => navigate("/sessions")}>Back to Sessions</Button>
        </div>
      </div>
    )
  }

  // Loading
  if (state === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  // Countdown
  if (state === "countdown") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="max-w-md text-center space-y-4">
          <Clock className="h-12 w-12 text-primary mx-auto" />
          <h1 className="text-2xl font-bold text-foreground">Session starts in {countdown}</h1>
          <p className="text-muted-foreground">
            You can join 15 minutes before the scheduled time.
            {booking?.scheduled_at && (
              <> Scheduled for {format(new Date(booking.scheduled_at), "MMM d 'at' h:mm a")}</>
            )}
          </p>
          <Button variant="ghost" onClick={() => navigate("/sessions")}>Back to Sessions</Button>
        </div>
      </div>
    )
  }

  // Lobby
  if (state === "lobby") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="max-w-lg w-full space-y-6 text-center">
          <h1 className="text-2xl font-bold text-foreground">Ready to join?</h1>
          <div className="relative aspect-video rounded-xl overflow-hidden bg-foreground/5 border border-border">
            <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
          </div>
          <p className="text-sm text-muted-foreground">Session with {otherName}</p>
          <div className="flex items-center justify-center gap-3">
            <Button
              variant={micOn ? "outline" : "destructive"}
              className="h-13 w-13"
              onClick={() => setMicOn(!micOn)}
              aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
            >
              {micOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
            </Button>
            <Button
              variant={camOn ? "outline" : "destructive"}
              className="h-13 w-13"
              onClick={() => setCamOn(!camOn)}
              aria-label={camOn ? "Turn off camera" : "Turn on camera"}
            >
              {camOn ? <Camera className="h-5 w-5" /> : <CameraOff className="h-5 w-5" />}
            </Button>
          </div>
          <Button variant="primary" size="lg" className="min-w-[200px]" onClick={joinRoom}>
            Join Session
          </Button>
        </div>
      </div>
    )
  }

  // Ended
  if (state === "ended") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-2xl font-bold text-foreground">Session Complete!</h1>
          <p className="text-muted-foreground">Great session with {otherName}.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button variant="outline" onClick={() => navigate(`/sessions/${bookingId}/notes`)}>View Session Notes</Button>
            <Button variant="primary" onClick={() => navigate(`/sessions/${bookingId}/review`)}>Leave Review</Button>
          </div>
          <Button variant="ghost" onClick={() => navigate("/sessions")}>Back to Sessions</Button>
        </div>
      </div>
    )
  }

  // In-room
  return (
    <div className="flex h-screen bg-foreground/5 overflow-hidden">
      <div className={`flex-1 flex flex-col relative ${notesOpen ? "mr-0" : ""}`}>
        {/* Main video area */}
        <div className="flex-1 relative bg-background flex items-center justify-center">
          <div className="text-center space-y-3">
            <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center text-3xl font-bold text-primary mx-auto">
              {otherName.charAt(0)}
            </div>
            <p className="text-muted-foreground">Waiting for {otherName} to join...</p>
            <div className="h-1 w-16 mx-auto rounded bg-primary/30 animate-pulse" />
          </div>

          {/* Self preview */}
          <div className="absolute bottom-20 right-4 w-40 aspect-video rounded-lg overflow-hidden bg-foreground/10 border border-border shadow-lg">
            <div className="w-full h-full flex items-center justify-center text-sm text-muted-foreground">You</div>
          </div>

          {/* Captions */}
          {captionsOn && caption && (
            <div className="absolute bottom-20 left-1/2 -translate-x-1/2 max-w-xl px-4 py-2 rounded-lg bg-foreground/80 text-primary-foreground text-sm text-center">
              {caption}
            </div>
          )}
        </div>

        {/* Control bar */}
        <div className="flex items-center justify-center gap-2 py-3 px-4 bg-card border-t border-border">
          <Button
            variant={micOn ? "outline" : "destructive"}
            className="h-13 w-13"
            onClick={() => setMicOn(!micOn)}
            aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
          >
            {micOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
          </Button>
          <Button
            variant={camOn ? "outline" : "destructive"}
            className="h-13 w-13"
            onClick={() => setCamOn(!camOn)}
            aria-label={camOn ? "Turn off camera" : "Turn on camera"}
          >
            {camOn ? <Camera className="h-5 w-5" /> : <CameraOff className="h-5 w-5" />}
          </Button>
          <Button variant="outline" className="h-13 w-13" aria-label="Share your screen">
            <Monitor className="h-5 w-5" />
          </Button>
          <Button
            variant={captionsOn ? "secondary" : "outline"}
            className="h-13 w-13"
            onClick={() => setCaptionsOn(!captionsOn)}
            aria-label="Toggle live captions"
          >
            <Subtitles className="h-5 w-5" />
          </Button>
          <Button
            variant={notesOpen ? "secondary" : "outline"}
            className="h-13 w-13"
            onClick={() => setNotesOpen(!notesOpen)}
            aria-label="Open session notes panel"
          >
            <FileText className="h-5 w-5" />
          </Button>
          <Button
            variant="destructive"
            className="h-13 w-13"
            onClick={() => setLeaveConfirm(true)}
            aria-label="Leave session"
          >
            <PhoneOff className="h-5 w-5" />
          </Button>
        </div>

        {/* Leave confirmation */}
        {leaveConfirm && (
          <div className="absolute inset-0 bg-foreground/40 flex items-center justify-center z-50">
            <div className="bg-card rounded-xl p-6 max-w-sm text-center space-y-4 border border-border shadow-xl">
              <h2 className="text-lg font-bold text-foreground">Leave Session?</h2>
              <p className="text-sm text-muted-foreground">Are you sure you want to leave this session?</p>
              <div className="flex gap-3 justify-center">
                <Button variant="outline" onClick={() => setLeaveConfirm(false)}>Stay</Button>
                <Button variant="destructive" onClick={leaveRoom}>Leave</Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Notes panel */}
      {notesOpen && (
        <div className="w-[35%] min-w-[300px] max-w-[500px] border-l border-border bg-card overflow-y-auto p-4">
          <h2 className="font-semibold text-foreground mb-3">Session Notes</h2>
          <Textarea placeholder="Take notes during the session..." className="min-h-[300px] resize-y" />
        </div>
      )}
    </div>
  )
}
