import * as React from "react"
import {
  Video, FileText, Clapperboard, MessageSquare, Search, FileCheck,
  Link2, Map, Mic, Palette, Settings,
} from "lucide-react"

export const SERVICE_TYPES = [
  { value: "intro_call", label: "15-min Intro Call", emoji: "🎬", description: "A quick first conversation. No prep needed.", icon: Clapperboard, defaultTitle: "Free 15-min Intro Call" },
  { value: "video_chat", label: "30-min Video Chat", emoji: "💬", description: "A focused one-on-one conversation.", icon: MessageSquare, defaultTitle: "30-min Video Chat" },
  { value: "deep_dive", label: "60-min Deep Dive", emoji: "🔍", description: "An in-depth session for complex goals.", icon: Search, defaultTitle: "60-min Deep Dive Session" },
  { value: "resume_review", label: "Resume Review", emoji: "📄", description: "Written feedback on a CV/resume upload.", icon: FileText, defaultTitle: "Resume Review + Written Feedback" },
  { value: "cover_letter", label: "Cover Letter Review", emoji: "✉️", description: "Written feedback on a cover letter.", icon: FileCheck, defaultTitle: "Cover Letter Review + Feedback" },
  { value: "linkedin_review", label: "LinkedIn Profile Review", emoji: "🔗", description: "Feedback on a LinkedIn profile.", icon: Link2, defaultTitle: "LinkedIn Profile Review" },
  { value: "job_search", label: "Job Search Strategy", emoji: "🗺️", description: "A plan for finding and landing the right role.", icon: Map, defaultTitle: "Job Search Strategy Session" },
  { value: "mock_interview", label: "Mock Interview", emoji: "🎤", description: "Practice interview with real feedback.", icon: Mic, defaultTitle: "Mock Interview — Practice & Feedback" },
  { value: "portfolio_review", label: "Portfolio Review", emoji: "🎨", description: "Feedback on a creative or professional portfolio.", icon: Palette, defaultTitle: "Portfolio Review" },
  { value: "custom", label: "Custom Service", emoji: "⚙️", description: "Name and describe your own offering.", icon: Settings, defaultTitle: "" },
] as const

export function getServiceType(value: string) {
  return SERVICE_TYPES.find(t => t.value === value) || SERVICE_TYPES[SERVICE_TYPES.length - 1]
}

export function getServiceIcon(type: string) {
  return getServiceType(type).icon
}
