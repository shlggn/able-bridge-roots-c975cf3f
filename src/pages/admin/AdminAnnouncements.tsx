import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { Megaphone, Send } from "lucide-react"

export default function AdminAnnouncements() {
  const [subject, setSubject] = React.useState("")
  const [target, setTarget] = React.useState("all_users")
  const [body, setBody] = React.useState("")

  const handleSend = () => {
    if (!subject.trim() || !body.trim()) { toast.error("Subject and body are required"); return }
    // In production this would call an edge function to send emails
    toast.success(`Announcement "${subject}" would be sent to ${target.replace(/_/g, " ")}`)
    setSubject("")
    setBody("")
  }

  return (
    <div className="max-w-3xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Megaphone className="h-4 w-4" /> New Announcement
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium text-foreground">Subject</label>
            <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Announcement subject..." className="mt-1" />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Target Audience</label>
            <Select value={target} onValueChange={setTarget}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all_users">All Users</SelectItem>
                <SelectItem value="all_mentees">All Mentees</SelectItem>
                <SelectItem value="all_mentors">All Mentors</SelectItem>
                <SelectItem value="unverified_mentors">Unverified Mentors</SelectItem>
                <SelectItem value="no_stripe_mentors">Mentors Not on Stripe</SelectItem>
                <SelectItem value="inactive_30d">Users Inactive 30+ Days</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Body</label>
            <Textarea
              value={body}
              onChange={e => setBody(e.target.value)}
              placeholder="Write your announcement..."
              className="mt-1 min-h-[200px]"
            />
          </div>

          <div className="flex gap-2">
            <Button variant="primary" onClick={handleSend} disabled={!subject.trim() || !body.trim()}>
              <Send className="h-3.5 w-3.5 mr-1" /> Send Now
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
