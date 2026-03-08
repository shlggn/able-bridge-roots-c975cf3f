import * as React from "react"
import { useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/PageLayout"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/EmptyState"
import { SearchBar } from "@/components/discover/SearchBar"
import { FilterChips } from "@/components/discover/FilterChips"
import { MentorCard, MentorCardSkeleton } from "@/components/discover/MentorCard"
import { useDiscover, useSavedMentors } from "@/hooks/useDiscover"
import { useAuth } from "@/contexts/AuthContext"
import { Search, X } from "lucide-react"

export default function Discover() {
  const { profile } = useAuth()
  const [searchInput, setSearchInput] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [sortBy, setSortBy] = React.useState("recommended")
  const [filters, setFilters] = React.useState<string[]>([])
  const [recDismissed, setRecDismissed] = React.useState(() => localStorage.getItem("rec_dismissed") === "true")

  // Debounce search
  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const { mentors, loading, loadingMore, hasMore, loadMore } = useDiscover({
    searchQuery: debouncedSearch,
    sortBy,
    filters,
  })
  const { savedIds, toggleSave } = useSavedMentors()

  const hasDisability = profile?.disability_types && profile.disability_types.length > 0 && profile.disability_visibility !== "private"
  const showSharedExperience = !!hasDisability

  const dismissRec = () => {
    setRecDismissed(true)
    localStorage.setItem("rec_dismissed", "true")
  }

  // Check shared experience for each mentor
  const checkShared = (mentor: typeof mentors[0]) => {
    if (!hasDisability || !profile?.disability_types) return false
    if (!mentor.disability_types || mentor.disability_visibility !== "public") return false
    return profile.disability_types.some((t: string) => mentor.disability_types!.includes(t))
  }

  // Recommendations: top 3 by simple score
  const recommended = React.useMemo(() => {
    if (recDismissed || mentors.length === 0) return []
    const goals = (profile as unknown as Record<string, unknown>)?.goals as string[] | undefined
    if (!goals || goals.length === 0) return mentors.slice(0, 3)
    return [...mentors]
      .map(m => {
        let score = 0
        const areas = m.expertise_areas || []
        score += goals.filter(g => areas.some(a => a.toLowerCase().includes(g.toLowerCase()))).length
        if (checkShared(m)) score += 2
        if (m.verified) score += 1
        if (m.has_free_service) score += 1
        return { ...m, _score: score }
      })
      .sort((a, b) => b._score - a._score)
      .slice(0, 3)
  }, [mentors, recDismissed, profile])

  return (
    <PageLayout>
      <h1 className="sr-only">Browse mentors</h1>

      <div className="space-y-6">
        {/* Search */}
        <SearchBar value={searchInput} onChange={setSearchInput} />

        {/* Searching indicator */}
        {searchInput !== debouncedSearch && (
          <p className="text-sm text-muted-foreground" aria-live="polite">Searching…</p>
        )}

        {/* Filters */}
        <FilterChips active={filters} onChange={setFilters} showSharedExperience={showSharedExperience} />

        {/* Results count + sort */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Showing {mentors.length} mentor{mentors.length !== 1 ? "s" : ""}
          </p>
          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-sm text-muted-foreground">Sort:</label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm min-h-[44px]"
            >
              <option value="recommended">Recommended</option>
              <option value="highest_rated">Highest rated</option>
              <option value="most_sessions">Most sessions</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </div>

        {/* Recommendations */}
        {!recDismissed && recommended.length > 0 && !debouncedSearch && filters.length === 0 && (
          <section className="rounded-xl border border-border bg-secondary/30 p-5" aria-label="Recommended mentors">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-lg font-semibold text-foreground">Recommended for you</h2>
              <button onClick={dismissRec} className="text-muted-foreground hover:text-foreground min-h-[44px] min-w-[44px] flex items-center justify-center" aria-label="Dismiss recommendations">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground mb-4">Based on your goals from onboarding</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recommended.map(m => (
                <MentorCard
                  key={m.user_id}
                  mentor={m}
                  isSaved={savedIds.has(m.user_id)}
                  onToggleSave={toggleSave}
                  showSharedExperience={checkShared(m)}
                />
              ))}
            </div>
          </section>
        )}

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => <MentorCardSkeleton key={i} />)}
          </div>
        ) : mentors.length === 0 ? (
          <EmptyState
            icon={Search}
            heading="No mentors found"
            description="Try different search terms or remove some filters."
            actionLabel="Clear all filters"
            onAction={() => { setFilters([]); setSearchInput("") }}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {mentors.map(m => (
                <MentorCard
                  key={m.user_id}
                  mentor={m}
                  isSaved={savedIds.has(m.user_id)}
                  onToggleSave={toggleSave}
                  showSharedExperience={checkShared(m)}
                />
              ))}
            </div>

            {/* Load more */}
            {hasMore && (
              <div className="text-center space-y-2 pt-4">
                <p className="text-sm text-muted-foreground">
                  Showing {mentors.length} of {mentors.length}+ mentors
                </p>
                <Button variant="secondary" onClick={loadMore} loading={loadingMore}>
                  Load more
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </PageLayout>
  )
}
