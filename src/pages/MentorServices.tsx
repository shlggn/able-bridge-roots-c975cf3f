import * as React from "react"
import { useNavigate, Link } from "react-router-dom"
import { PageLayout } from "@/components/PageLayout"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/EmptyState"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { useServices, type ServiceData } from "@/hooks/useServices"
import { usePackages } from "@/hooks/usePackages"
import { useFeatureFlag } from "@/hooks/useFeatureFlag"
import { PackageCreateDrawer } from "@/components/packages/PackageCreateDrawer"
import { getServiceType } from "@/lib/serviceTypes"
import { Briefcase, Pencil, Trash2, Plus, Clock, Video, FileText, ArrowLeftRight, Package, Tag } from "lucide-react"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

function DeliveryBadge({ format }: { format: string }) {
  const config: Record<string, { label: string; icon: React.ReactNode }> = {
    live: { label: "Live Video", icon: <Video className="h-3 w-3" /> },
    async: { label: "Async", icon: <FileText className="h-3 w-3" /> },
    either: { label: "Live or Async", icon: <ArrowLeftRight className="h-3 w-3" /> },
  }
  const c = config[format] || config.live
  return (
    <Badge variant="outline" className="gap-1 text-xs">
      {c.icon} {c.label}
    </Badge>
  )
}

function ServiceCard({ service, onToggle, onDelete }: {
  service: ServiceData
  onToggle: (id: string, active: boolean) => void
  onDelete: (id: string) => void
}) {
  const navigate = useNavigate()
  const st = getServiceType(service.type)
  const Icon = st.icon
  const paused = !service.is_active
  const draft = service.is_draft

  const durationLabel = service.delivery_format === "async"
    ? `Returns in ${service.async_turnaround_days || 3} days`
    : service.duration_minutes
      ? `${service.duration_minutes} min`
      : null

  return (
    <div className={`rounded-xl border p-5 transition-colors ${paused ? "bg-muted border-border opacity-70" : "bg-card border-border"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-secondary">
            <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-foreground truncate">{service.title}</h3>
              {draft && <Badge variant="outline" className="text-xs">Draft</Badge>}
              {paused && !draft && <Badge variant="outline" className="text-xs text-muted-foreground">Paused</Badge>}
            </div>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <DeliveryBadge format={service.delivery_format} />
              {service.is_free ? (
                <Badge className="bg-success text-primary-foreground text-xs">Free</Badge>
              ) : (
                <Badge variant="default" className="text-xs">${Number(service.price_usd).toFixed(0)}</Badge>
              )}
              {durationLabel && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" aria-hidden="true" /> {durationLabel}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {service.booking_count} booking{service.booking_count !== 1 ? "s" : ""} this month
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <label htmlFor={`toggle-${service.id}`} className="text-xs text-muted-foreground">
              {service.is_active ? "Active" : "Paused"}
            </label>
            <Switch
              id={`toggle-${service.id}`}
              checked={service.is_active}
              onCheckedChange={(checked) => onToggle(service.id, checked)}
              aria-label={`${service.is_active ? "Pause" : "Activate"} ${service.title}`}
            />
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={() => navigate(`/mentor/services/${service.id}/edit`)} aria-label={`Edit ${service.title}`}>
              <Pencil className="h-4 w-4" />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" aria-label={`Delete ${service.title}`}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete service?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete "{service.title}". This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => onDelete(service.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>
    </div>
  )
}

function PackageCard({ pkg, onToggle, onDelete }: {
  pkg: any
  onToggle: (id: string, active: boolean) => void
  onDelete: (id: string) => void
}) {
  const saving = pkg.service_price
    ? (pkg.session_count * pkg.service_price - Number(pkg.package_price_usd)).toFixed(0)
    : null

  return (
    <div className={`rounded-xl border p-5 transition-colors ${!pkg.is_active ? "bg-muted border-border opacity-70" : "bg-card border-border"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-secondary">
            <Package className="h-6 w-6 text-primary" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-foreground truncate">{pkg.title}</h3>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <Badge variant="default" className="text-xs">${Number(pkg.package_price_usd).toFixed(0)}</Badge>
              <span className="text-xs text-muted-foreground">{pkg.session_count} sessions</span>
              {saving && Number(saving) > 0 && (
                <Badge className="bg-success text-primary-foreground text-xs">Save ${saving}</Badge>
              )}
            </div>
            {pkg.service_title && (
              <p className="text-xs text-muted-foreground mt-1">Based on: {pkg.service_title}</p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {pkg.expiry_months ? `Use within ${pkg.expiry_months} month${pkg.expiry_months > 1 ? "s" : ""}` : "No expiry"}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground">{pkg.is_active ? "Active" : "Paused"}</label>
            <Switch checked={pkg.is_active} onCheckedChange={c => onToggle(pkg.id, c)} />
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm"><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete package?</AlertDialogTitle>
                <AlertDialogDescription>This will permanently delete "{pkg.title}".</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => onDelete(pkg.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  )
}

export default function MentorServices() {
  const navigate = useNavigate()
  const { services, loading, toggleActive, deleteService } = useServices()
  const { packages, loading: pkgLoading, createPackage, togglePackage, deletePackage } = usePackages()
  const packagesEnabled = useFeatureFlag("feature_packages")
  const [pkgDrawerOpen, setPkgDrawerOpen] = React.useState(false)

  if (loading) {
    return (
      <PageLayout>
        <div className="space-y-4">
          <Skeleton className="h-10 w-48" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-36" />
            <Skeleton className="h-36" />
          </div>
        </div>
      </PageLayout>
    )
  }

  const showPackages = packagesEnabled === true

  return (
    <PageLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Your Services</h1>
        <div className="flex items-center gap-2">
          <Link to="/mentor/discounts">
            <Button variant="outline" size="sm"><Tag className="h-4 w-4 mr-1" /> Discounts</Button>
          </Link>
        </div>
      </div>

      {showPackages ? (
        <Tabs defaultValue="services" className="space-y-4">
          <TabsList>
            <TabsTrigger value="services">Individual Services</TabsTrigger>
            <TabsTrigger value="packages">Packages</TabsTrigger>
          </TabsList>

          <TabsContent value="services">
            <div className="flex justify-end mb-4">
              <Button variant="primary" onClick={() => navigate("/mentor/services/new")}>
                <Plus className="h-4 w-4 mr-1" /> Add New Service
              </Button>
            </div>
            {services.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                heading="You haven't added any services yet"
                description="Add your first service so mentees can book with you."
                actionLabel="Add My First Service"
                onAction={() => navigate("/mentor/services/new")}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {services.map(s => (
                  <ServiceCard key={s.id} service={s} onToggle={toggleActive} onDelete={deleteService} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="packages">
            <div className="flex justify-end mb-4">
              <Button variant="primary" onClick={() => setPkgDrawerOpen(true)}>
                <Plus className="h-4 w-4 mr-1" /> Create Package
              </Button>
            </div>
            {pkgLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Skeleton className="h-36" />
                <Skeleton className="h-36" />
              </div>
            ) : packages.length === 0 ? (
              <EmptyState
                icon={Package}
                heading="No packages yet"
                description="Create session packages to offer discounts for multiple bookings."
                actionLabel="Create Package"
                onAction={() => setPkgDrawerOpen(true)}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {packages.map(p => (
                  <PackageCard key={p.id} pkg={p} onToggle={togglePackage} onDelete={deletePackage} />
                ))}
              </div>
            )}
            <PackageCreateDrawer
              open={pkgDrawerOpen}
              onOpenChange={setPkgDrawerOpen}
              services={services}
              onSave={createPackage}
            />
          </TabsContent>
        </Tabs>
      ) : (
        <>
          <div className="flex justify-end mb-4">
            <Button variant="primary" onClick={() => navigate("/mentor/services/new")}>
              <Plus className="h-4 w-4 mr-1" /> Add New Service
            </Button>
          </div>
          {services.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              heading="You haven't added any services yet"
              description="Add your first service so mentees can book with you."
              actionLabel="Add My First Service"
              onAction={() => navigate("/mentor/services/new")}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {services.map(s => (
                <ServiceCard key={s.id} service={s} onToggle={toggleActive} onDelete={deleteService} />
              ))}
            </div>
          )}
        </>
      )}
    </PageLayout>
  )
}
