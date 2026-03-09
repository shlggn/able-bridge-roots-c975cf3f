import { Link } from "react-router-dom"
import { ShieldX } from "lucide-react"

export default function Forbidden() {
  return (
    <div className="flex min-h-screen items-center justify-center" style={{ background: "#fff" }}>
      <div className="text-center space-y-4 max-w-md px-4">
        <div className="mx-auto h-16 w-16 rounded-2xl flex items-center justify-center" style={{ background: "#EEF2FF" }}>
          <ShieldX className="h-8 w-8" style={{ color: "#5B5EA6" }} />
        </div>
        <p className="text-8xl font-bold" style={{ color: "#5B5EA6" }}>403</p>
        <h1 className="text-2xl font-bold text-gray-900">Access restricted</h1>
        <p className="text-gray-500">This area is for AbleBridge staff only.</p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-medium transition-colors"
          style={{ background: "#5B5EA6", color: "#fff" }}
        >
          ← Go to home page
        </Link>
      </div>
    </div>
  )
}
