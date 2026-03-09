import * as React from "react"
import { supabase } from "@/integrations/supabase/client"

export function useFeatureFlag(key: string) {
  const [enabled, setEnabled] = React.useState<boolean | null>(null)

  React.useEffect(() => {
    const load = async () => {
      try {
        const { data } = await supabase
          .from("platform_settings")
          .select("value")
          .eq("key", key)
          .maybeSingle()
        setEnabled(data?.value === true || data?.value === "true")
      } catch {
        setEnabled(false)
      }
    }
    load()
  }, [key])

  return enabled
}
