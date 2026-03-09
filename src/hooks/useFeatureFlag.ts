import * as React from "react"
import { supabase } from "@/integrations/supabase/client"

export function useFeatureFlag(key: string) {
  const [enabled, setEnabled] = React.useState<boolean | null>(null)

  React.useEffect(() => {
    supabase
      .from("platform_settings")
      .select("value")
      .eq("key", key)
      .maybeSingle()
      .then(({ data }) => {
        setEnabled(data?.value === true || data?.value === "true")
      })
      .catch(() => setEnabled(false))
  }, [key])

  return enabled
}
