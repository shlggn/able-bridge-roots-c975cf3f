import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const results: string[] = [];

  // Helper to create user
  async function createUser(email: string, password: string, fullName: string) {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error && error.message.includes("already been registered")) {
      const { data: list } = await supabase.auth.admin.listUsers();
      const existing = list?.users?.find((u: any) => u.email === email);
      if (existing) return existing.id;
      throw error;
    }
    if (error) throw error;
    return data.user.id;
  }

  try {
    // ── CLEAN UP PREVIOUS SEED DATA ──
    const testEmails = ["mentee@test.com", "mentor@test.com", "mentor2@test.com", "mentor3@test.com", "mentee2@test.com", "admin@test.com"];
    const { data: existingUsers } = await supabase.auth.admin.listUsers();
    const existingTestUsers = existingUsers?.users?.filter((u: any) => testEmails.includes(u.email ?? "")) || [];
    const existingIds = existingTestUsers.map((u: any) => u.id);
    
    if (existingIds.length > 0) {
      // Delete dependent data first (cascades handle most, but clean up orphans)
      await supabase.from("messages").delete().in("sender_id", existingIds);
      await supabase.from("conversations").delete().or(existingIds.map(id => `mentee_id.eq.${id}`).join(","));
      await supabase.from("reviews").delete().in("mentee_id", existingIds);
      await supabase.from("bookings").delete().in("mentee_id", existingIds);
      await supabase.from("saved_mentors").delete().in("mentee_id", existingIds);
      await supabase.from("profile_views").delete().in("mentor_id", existingIds);
      await supabase.from("discount_code_usage").delete().in("mentee_id", existingIds);
      await supabase.from("discount_codes").delete().in("mentor_id", existingIds);
      await supabase.from("service_packages").delete().in("mentor_id", existingIds);
      await supabase.from("services").delete().in("mentor_id", existingIds);
      await supabase.from("milestones").delete().in("goal_id", 
        (await supabase.from("goals").select("id").in("mentee_id", existingIds)).data?.map((g: any) => g.id) || []
      );
      await supabase.from("goals").delete().in("mentee_id", existingIds);
      await supabase.from("goal_checkins").delete().in("mentee_id", existingIds);
      await supabase.from("notifications").delete().in("user_id", existingIds);
      await supabase.from("accessibility_settings").delete().in("user_id", existingIds);
      await supabase.from("onboarding_responses").delete().in("user_id", existingIds);
      await supabase.from("user_roles").delete().in("user_id", existingIds);
      await supabase.from("mentor_profiles").delete().in("user_id", existingIds);
      // Delete users last
      for (const id of existingIds) {
        await supabase.auth.admin.deleteUser(id);
      }
      results.push(`Cleaned up ${existingIds.length} existing test users`);
    }

    // ── CREATE USERS ──
    const menteeId = await createUser("mentee@test.com", "Test1234!", "Sarah Thompson");
    results.push(`Mentee: ${menteeId}`);

    const mentorId = await createUser("mentor@test.com", "Test1234!", "Marcus Davis");
    results.push(`Mentor: ${mentorId}`);

    const mentor2Id = await createUser("mentor2@test.com", "Test1234!", "Priya Kapoor");
    results.push(`Mentor2: ${mentor2Id}`);

    const mentor3Id = await createUser("mentor3@test.com", "Test1234!", "James Chen");
    results.push(`Mentor3: ${mentor3Id}`);

    const mentee2Id = await createUser("mentee2@test.com", "Test1234!", "Alex Rivera");
    results.push(`Mentee2: ${mentee2Id}`);

    const adminId = await createUser("admin@test.com", "Test1234!", "Admin User");
    results.push(`Admin: ${adminId}`);

    // ── UPDATE PROFILES ──
    await supabase.from("profiles").update({
      role: "mentee",
      onboarding_complete: true,
      goals: ["Finding a new job", "Interview preparation"],
      experience_level: "mid",
      disability_types: ["Neurodivergent (ADHD, autism, dyslexia, etc.)"],
      disability_visibility: "mentors",
      communication_prefs: ["Written summary after sessions"],
    }).eq("id", menteeId);

    await supabase.from("profiles").update({
      role: "mentee",
      onboarding_complete: true,
      goals: ["Career change", "Skill development"],
      experience_level: "early",
    }).eq("id", mentee2Id);

    await supabase.from("profiles").update({
      role: "mentor",
      onboarding_complete: true,
      full_name: "Marcus Davis",
      professional_headline: "Senior Software Engineer & Disability Advocate",
      job_title: "Senior Software Engineer",
      company: "Tech Corp",
      years_experience: "10+",
      expertise_areas: ["Software Engineering", "Career Growth", "Interview Prep", "ADHD in Tech"],
      disability_connection: "lived_experience",
      disability_statement: "Living and thriving with ADHD in the tech industry for over a decade.",
      mentorship_style: "collaborative",
      mentee_preference: "all",
    }).eq("id", mentorId);

    await supabase.from("profiles").update({
      role: "mentor",
      onboarding_complete: true,
      full_name: "Priya Kapoor",
      professional_headline: "Disability Employment Consultant",
      job_title: "Employment Consultant",
      company: "Inclusive Careers Ltd",
      years_experience: "5-10",
      expertise_areas: ["Resume Writing", "Job Search", "Disability Employment", "LinkedIn"],
      disability_connection: "professional",
      disability_statement: "Specialist in disability employment with 8 years helping people find meaningful work.",
      mentorship_style: "structured",
      mentee_preference: "all",
    }).eq("id", mentor2Id);

    await supabase.from("profiles").update({
      role: "mentor",
      onboarding_complete: true,
      full_name: "James Chen",
      professional_headline: "UX Designer & Accessibility Expert",
      job_title: "Lead UX Designer",
      company: "DesignCo",
      years_experience: "5-10",
      expertise_areas: ["UX Design", "Accessibility", "Portfolio Review", "Career Change"],
      disability_connection: "lived_experience",
      disability_statement: "Deaf designer passionate about making digital products accessible for everyone.",
      mentorship_style: "hands_on",
      mentee_preference: "disability_community",
    }).eq("id", mentor3Id);

    await supabase.from("profiles").update({
      role: "mentee",
      onboarding_complete: true,
      full_name: "Admin User",
    }).eq("id", adminId);

    // ── ADMIN ROLE ──
    await supabase.from("user_roles").upsert({
      user_id: adminId,
      role: "admin",
    }, { onConflict: "user_id,role" });

    // ── MENTOR PROFILES ──
    const mentorProfiles = [
      {
        user_id: mentorId,
        username: "marcus-davis",
        headline: "Senior Software Engineer & Disability Advocate",
        bio: "I've spent 12 years in tech, building products at companies from startups to FAANG. As someone with ADHD, I know firsthand the challenges of navigating a neurotypical workplace. I'm here to help you build the career you deserve.",
        community_statement: "My ADHD diagnosis at 25 changed everything. I went from struggling to thriving once I found the right strategies. Now I help others do the same.",
        location: "London, UK",
        timezone: "Europe/London",
        languages: ["English"],
        accessibility_offerings: ["Written summary after sessions", "Flexible scheduling"],
        verified: true,
        completeness_score: 90,
        total_sessions: 47,
        average_rating: 4.8,
        review_count: 23,
        work_experience: [
          { title: "Senior Software Engineer", company: "Tech Corp", startYear: "2020", current: true },
          { title: "Software Engineer", company: "StartupXYZ", startYear: "2016", endYear: "2020" },
        ],
      },
      {
        user_id: mentor2Id,
        username: "priya-kapoor",
        headline: "Disability Employment Consultant",
        bio: "I help people with disabilities find, get, and keep great jobs. With 8 years of experience in disability employment services, I've helped hundreds of people navigate the job market with confidence.",
        community_statement: "Every person deserves meaningful employment. I've dedicated my career to making that happen for the disability community.",
        location: "Manchester, UK",
        timezone: "Europe/London",
        languages: ["English", "Hindi"],
        accessibility_offerings: ["Live captions", "Written summary after sessions", "Extra time"],
        verified: true,
        completeness_score: 85,
        total_sessions: 89,
        average_rating: 4.9,
        review_count: 41,
        work_experience: [
          { title: "Senior Employment Consultant", company: "Inclusive Careers Ltd", startYear: "2019", current: true },
          { title: "Employment Advisor", company: "Disability Works", startYear: "2016", endYear: "2019" },
        ],
      },
      {
        user_id: mentor3Id,
        username: "james-chen",
        headline: "UX Designer & Accessibility Expert",
        bio: "As a Deaf designer, I bring a unique perspective to UX. I specialise in accessible design and have helped dozens of people break into UX/UI careers. Let's build something amazing together.",
        community_statement: "Being Deaf has made me a better designer. I want to show others that disability is a strength in creative industries.",
        location: "Bristol, UK",
        timezone: "Europe/London",
        languages: ["English", "BSL"],
        accessibility_offerings: ["Sign language support (BSL)", "Written communication preferred", "Async options available"],
        verified: true,
        completeness_score: 80,
        total_sessions: 31,
        average_rating: 4.7,
        review_count: 15,
        work_experience: [
          { title: "Lead UX Designer", company: "DesignCo", startYear: "2021", current: true },
          { title: "UX Designer", company: "AgencyOne", startYear: "2018", endYear: "2021" },
        ],
      },
    ];

    for (const mp of mentorProfiles) {
      const { error } = await supabase.from("mentor_profiles").upsert(mp, { onConflict: "user_id" });
      if (error) results.push(`mentor_profile error: ${error.message}`);
    }

    // ── SERVICES ──
    const services = [
      {
        mentor_id: mentorId, type: "intro_call", title: "15-min Intro Chat",
        description: "A quick, no-pressure conversation to see if we're a good fit.", delivery_format: "video",
        is_free: true, duration_minutes: 15, is_active: true, is_draft: false, cancellation_policy: "flexible",
      },
      {
        mentor_id: mentorId, type: "mock_interview", title: "Technical Mock Interview",
        description: "Practice coding interviews with real-time feedback from a senior engineer.",
        delivery_format: "video", is_free: false, price_usd: 55, duration_minutes: 60,
        is_active: true, is_draft: false, cancellation_policy: "up_to_24h",
      },
      {
        mentor_id: mentorId, type: "career_session", title: "ADHD Career Strategy Session",
        description: "60 minutes focused on building career strategies that work with your ADHD, not against it.",
        delivery_format: "video", is_free: false, price_usd: 65, duration_minutes: 60,
        is_active: true, is_draft: false, cancellation_policy: "up_to_24h",
      },
      {
        mentor_id: mentor2Id, type: "intro_call", title: "Free Discovery Call",
        description: "Let's chat about your career goals and how I can help.",
        delivery_format: "video", is_free: true, duration_minutes: 15,
        is_active: true, is_draft: false, cancellation_policy: "flexible",
      },
      {
        mentor_id: mentor2Id, type: "resume_review", title: "Disability-Confident Resume Review",
        description: "I'll review your resume with a focus on presenting your strengths and addressing employment gaps with confidence.",
        delivery_format: "async", is_free: false, price_usd: 30, async_turnaround_days: 3,
        is_active: true, is_draft: false, cancellation_policy: "up_to_24h",
      },
      {
        mentor_id: mentor2Id, type: "job_search", title: "Job Search Strategy Session",
        description: "Build a personalised job search plan, including disability-friendly employers and reasonable adjustment strategies.",
        delivery_format: "video", is_free: false, price_usd: 50, duration_minutes: 60,
        is_active: true, is_draft: false, cancellation_policy: "up_to_24h",
      },
      {
        mentor_id: mentor2Id, type: "linkedin_review", title: "LinkedIn Profile Makeover",
        description: "Transform your LinkedIn profile to attract the right recruiters and opportunities.",
        delivery_format: "async", is_free: false, price_usd: 35, async_turnaround_days: 3,
        is_active: true, is_draft: false, cancellation_policy: "up_to_24h",
      },
      {
        mentor_id: mentor3Id, type: "intro_call", title: "Quick Intro (15 min)",
        description: "A brief introduction — let's see how I can support your design career.",
        delivery_format: "video", is_free: true, duration_minutes: 15,
        is_active: true, is_draft: false, cancellation_policy: "flexible",
      },
      {
        mentor_id: mentor3Id, type: "career_session", title: "Portfolio Review & Career Advice",
        description: "Get detailed feedback on your UX portfolio and career direction from a Lead Designer.",
        delivery_format: "video", is_free: false, price_usd: 60, duration_minutes: 60,
        is_active: true, is_draft: false, cancellation_policy: "up_to_24h",
      },
    ];

    const { data: serviceData } = await supabase.from("services").insert(services).select("id, mentor_id, type, title, price_usd");
    results.push(`Services created: ${serviceData?.length || 0}`);

    // ── BOOKINGS ──
    const introService = serviceData?.find((s: any) => s.mentor_id === mentorId && s.type === "intro_call");
    const mockService = serviceData?.find((s: any) => s.mentor_id === mentorId && s.type === "mock_interview");
    const resumeService = serviceData?.find((s: any) => s.mentor_id === mentor2Id && s.type === "resume_review");
    const portfolioService = serviceData?.find((s: any) => s.mentor_id === mentor3Id && s.type === "career_session");

    const bookings = [];
    if (introService) {
      bookings.push({
        mentee_id: menteeId, mentor_id: mentorId, service_id: introService.id,
        status: "completed", scheduled_at: new Date(Date.now() - 14 * 86400000).toISOString(),
        duration_minutes: 15, completed_at: new Date(Date.now() - 14 * 86400000).toISOString(),
      });
    }
    if (mockService) {
      bookings.push({
        mentee_id: menteeId, mentor_id: mentorId, service_id: mockService.id,
        status: "completed", scheduled_at: new Date(Date.now() - 7 * 86400000).toISOString(),
        duration_minutes: 60, completed_at: new Date(Date.now() - 7 * 86400000).toISOString(),
        payment_status: "paid",
      });
      bookings.push({
        mentee_id: menteeId, mentor_id: mentorId, service_id: mockService.id,
        status: "confirmed", scheduled_at: new Date(Date.now() + 3 * 86400000).toISOString(),
        duration_minutes: 60, payment_status: "paid",
      });
    }
    if (resumeService) {
      bookings.push({
        mentee_id: menteeId, mentor_id: mentor2Id, service_id: resumeService.id,
        status: "completed", scheduled_at: new Date(Date.now() - 10 * 86400000).toISOString(),
        completed_at: new Date(Date.now() - 8 * 86400000).toISOString(),
        payment_status: "paid",
      });
      bookings.push({
        mentee_id: mentee2Id, mentor_id: mentor2Id, service_id: resumeService.id,
        status: "completed", scheduled_at: new Date(Date.now() - 5 * 86400000).toISOString(),
        completed_at: new Date(Date.now() - 3 * 86400000).toISOString(),
        payment_status: "paid",
      });
    }
    if (portfolioService) {
      bookings.push({
        mentee_id: mentee2Id, mentor_id: mentor3Id, service_id: portfolioService.id,
        status: "confirmed", scheduled_at: new Date(Date.now() + 5 * 86400000).toISOString(),
        duration_minutes: 60, payment_status: "paid",
      });
    }

    const { data: bookingData } = await supabase.from("bookings").insert(bookings).select("id, mentee_id, mentor_id, status");
    results.push(`Bookings created: ${bookingData?.length || 0}`);

    // ── REVIEWS ──
    const completedBookings = bookingData?.filter((b: any) => b.status === "completed") || [];
    const reviews = [];
    if (completedBookings[0]) {
      reviews.push({
        booking_id: completedBookings[0].id, mentee_id: menteeId, mentor_id: mentorId,
        rating: 5, review_text: "Marcus is incredible. He understood my ADHD challenges immediately and gave me actionable strategies for my job search. Highly recommend!",
        quick_tags: ["Knowledgeable", "Supportive", "Actionable advice"],
      });
    }
    if (completedBookings[1]) {
      reviews.push({
        booking_id: completedBookings[1].id, mentee_id: menteeId, mentor_id: mentorId,
        rating: 5, review_text: "The mock interview was exactly what I needed. Marcus gave honest feedback and helped me reframe my disability as a strength in interviews.",
        quick_tags: ["Great feedback", "Confidence boosting"],
      });
    }
    if (completedBookings[2]) {
      reviews.push({
        booking_id: completedBookings[2].id, mentee_id: menteeId, mentor_id: mentor2Id,
        rating: 5, review_text: "Priya completely transformed my resume. She knew exactly how to present employment gaps and highlight transferable skills. Worth every penny.",
        quick_tags: ["Expert", "Detailed feedback", "Life-changing"],
      });
    }
    if (completedBookings[3]) {
      reviews.push({
        booking_id: completedBookings[3].id, mentee_id: mentee2Id, mentor_id: mentor2Id,
        rating: 4, review_text: "Really helpful session. Priya gave me a clear plan for my job search and connected me with disability-friendly employers.",
        quick_tags: ["Practical", "Well-prepared"],
      });
    }

    if (reviews.length) {
      const { data: reviewData } = await supabase.from("reviews").insert(reviews).select("id");
      results.push(`Reviews created: ${reviewData?.length || 0}`);
    }

    // ── GOALS & MILESTONES ──
    const goals = [
      {
        mentee_id: menteeId, title: "Land a new software engineering role",
        template_used: "land_job", status: "active", is_shared_with_mentors: true,
        target_date: new Date(Date.now() + 90 * 86400000).toISOString().split("T")[0],
      },
      {
        mentee_id: menteeId, title: "Improve my interview skills",
        template_used: "build_skill", status: "active", is_shared_with_mentors: false,
      },
      {
        mentee_id: mentee2Id, title: "Change career to UX Design",
        template_used: "change_career", status: "active", is_shared_with_mentors: true,
        target_date: new Date(Date.now() + 180 * 86400000).toISOString().split("T")[0],
      },
    ];

    const { data: goalData } = await supabase.from("goals").insert(goals).select("id, mentee_id, title");
    results.push(`Goals created: ${goalData?.length || 0}`);

    if (goalData && goalData.length >= 3) {
      const milestones = [
        // Goal 1 milestones
        { goal_id: goalData[0].id, title: "Update resume with Marcus's feedback", sort_order: 0, is_complete: true, completed_at: new Date(Date.now() - 5 * 86400000).toISOString(), linked_service_type: "resume_review" },
        { goal_id: goalData[0].id, title: "Apply to 5 target companies", sort_order: 1, is_complete: false, due_date: new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0] },
        { goal_id: goalData[0].id, title: "Complete 3 mock interviews", sort_order: 2, is_complete: false, linked_service_type: "mock_interview", mentor_comment: "You're making great progress! Let's focus on system design next.", mentor_id: mentorId },
        { goal_id: goalData[0].id, title: "Get an offer", sort_order: 3, is_complete: false },
        // Goal 2 milestones
        { goal_id: goalData[1].id, title: "Research common interview formats", sort_order: 0, is_complete: true, completed_at: new Date(Date.now() - 3 * 86400000).toISOString() },
        { goal_id: goalData[1].id, title: "Practice behavioral questions", sort_order: 1, is_complete: false, due_date: new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0] },
        { goal_id: goalData[1].id, title: "Do a full mock interview", sort_order: 2, is_complete: false, linked_service_type: "mock_interview" },
        // Goal 3 milestones
        { goal_id: goalData[2].id, title: "Research UX design field", sort_order: 0, is_complete: true, completed_at: new Date(Date.now() - 10 * 86400000).toISOString() },
        { goal_id: goalData[2].id, title: "Connect with UX mentors on AbleBridge", sort_order: 1, is_complete: true, completed_at: new Date(Date.now() - 2 * 86400000).toISOString() },
        { goal_id: goalData[2].id, title: "Update LinkedIn for career change", sort_order: 2, is_complete: false, linked_service_type: "linkedin_review" },
        { goal_id: goalData[2].id, title: "Build first case study", sort_order: 3, is_complete: false, due_date: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0] },
      ];

      const { data: milestoneData } = await supabase.from("milestones").insert(milestones).select("id");
      results.push(`Milestones created: ${milestoneData?.length || 0}`);
    }

    // ── SAVED MENTORS ──
    await supabase.from("saved_mentors").upsert([
      { mentee_id: menteeId, mentor_id: mentorId },
      { mentee_id: menteeId, mentor_id: mentor3Id },
      { mentee_id: mentee2Id, mentor_id: mentor2Id },
    ], { onConflict: "id" });
    results.push("Saved mentors created");

    // ── DISCOUNT CODES ──
    const discountCodes = [
      { mentor_id: mentorId, code: "WELCOME20", discount_type: "percentage", discount_value: 20, max_uses: 50, uses_count: 12, is_active: true },
      { mentor_id: mentorId, code: "ADHD10", discount_type: "fixed", discount_value: 10, is_active: true },
      { mentor_id: mentor2Id, code: "FIRSTJOB", discount_type: "percentage", discount_value: 15, max_uses: 100, uses_count: 34, is_active: true },
      { mentor_id: mentor2Id, code: "EXPIRED01", discount_type: "percentage", discount_value: 25, is_active: false, expires_at: new Date(Date.now() - 30 * 86400000).toISOString() },
    ];
    const { data: discountData } = await supabase.from("discount_codes").insert(discountCodes).select("id");
    results.push(`Discount codes created: ${discountData?.length || 0}`);

    // ── SERVICE PACKAGES ──
    if (mockService) {
      await supabase.from("service_packages").insert([
        {
          mentor_id: mentorId, service_id: mockService.id,
          title: "3-Session Interview Prep Package", description: "Three mock interviews to get you fully prepared. Save $30!",
          session_count: 3, package_price_usd: 135, expiry_months: 3, is_active: true,
        },
      ]);
      results.push("Service packages created");
    }

    // ── PROFILE VIEWS ──
    const viewInserts = [];
    for (let i = 0; i < 45; i++) {
      viewInserts.push({
        mentor_id: mentorId,
        viewer_id: i % 3 === 0 ? menteeId : mentee2Id,
        viewed_at: new Date(Date.now() - Math.floor(Math.random() * 30) * 86400000).toISOString(),
      });
    }
    for (let i = 0; i < 30; i++) {
      viewInserts.push({
        mentor_id: mentor2Id,
        viewer_id: i % 2 === 0 ? menteeId : mentee2Id,
        viewed_at: new Date(Date.now() - Math.floor(Math.random() * 30) * 86400000).toISOString(),
      });
    }
    for (let i = 0; i < 20; i++) {
      viewInserts.push({
        mentor_id: mentor3Id,
        viewer_id: mentee2Id,
        viewed_at: new Date(Date.now() - Math.floor(Math.random() * 30) * 86400000).toISOString(),
      });
    }
    await supabase.from("profile_views").insert(viewInserts);
    results.push("Profile views created");

    // ── NOTIFICATIONS ──
    await supabase.from("notifications").insert([
      { user_id: menteeId, type: "booking_confirmed", title: "Booking confirmed", body: "Your mock interview with Marcus Davis is confirmed for next week.", link: "/sessions" },
      { user_id: menteeId, type: "review_reminder", title: "How was your session?", body: "Leave a review for your session with Priya Kapoor.", link: "/sessions" },
      { user_id: mentorId, type: "new_booking", title: "New booking!", body: "Sarah Thompson booked a Technical Mock Interview.", link: "/mentor/schedule" },
      { user_id: mentorId, type: "new_review", title: "New review received", body: "Sarah Thompson left you a 5-star review!", link: "/mentor/analytics" },
      { user_id: mentor2Id, type: "new_booking", title: "New booking!", body: "Alex Rivera booked a Resume Review.", link: "/mentor/schedule" },
    ]);
    results.push("Notifications created");

    // ── PLATFORM SETTINGS (feature flags + featured mentors) ──
    const settings = [
      { key: "feature_goals", value: true, description: "Enable goals and progress tracking" },
      { key: "feature_mentor_analytics", value: true, description: "Enable mentor analytics dashboard" },
      { key: "feature_packages", value: true, description: "Enable service packages" },
      { key: "featured_mentor_ids", value: [mentorId, mentor2Id, mentor3Id], description: "Mentor IDs to feature on landing page" },
    ];
    for (const s of settings) {
      await supabase.from("platform_settings").upsert(
        { key: s.key, value: s.value, description: s.description },
        { onConflict: "key" }
      );
    }
    results.push("Platform settings updated");

    // ── ACCESSIBILITY SETTINGS ──
    await supabase.from("accessibility_settings").upsert({
      user_id: menteeId, high_contrast: false, font_scale: 1.0, reduced_motion: false, dyslexia_font: false,
    }, { onConflict: "user_id" });
    results.push("Accessibility settings created");

    // ── CONVERSATIONS & MESSAGES ──
    if (bookingData && bookingData.length > 0) {
      const { data: convo } = await supabase.from("conversations").insert({
        booking_id: bookingData[0].id, mentee_id: menteeId, mentor_id: mentorId,
      }).select("id").single();

      if (convo) {
        await supabase.from("messages").insert([
          { conversation_id: convo.id, sender_id: menteeId, content: "Hi Marcus! Really looking forward to our session. I have a few questions about preparing for tech interviews with ADHD." },
          { conversation_id: convo.id, sender_id: mentorId, content: "Hey Sarah! Great to hear from you. I've got some strategies that really helped me. Let's cover those in our session. In the meantime, have you tried the Pomodoro technique for interview prep?" },
          { conversation_id: convo.id, sender_id: menteeId, content: "I haven't tried that yet but I've heard good things. I'll give it a go before our next session!" },
        ]);
        results.push("Conversations & messages created");
      }
    }

    return new Response(JSON.stringify({ success: true, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message, results }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
