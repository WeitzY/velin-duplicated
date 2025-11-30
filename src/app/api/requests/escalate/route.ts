import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { checkRateLimit, getClientIp, rateLimiters } from '@/lib/utils/rate-limit'

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const clientIp = getClientIp(request)
    const rateLimit = checkRateLimit(clientIp, rateLimiters.api)
    
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      )
    }

    const supabase = await createClient()
    
    // Verify authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get the staff profile
    const { data: staffProfile, error: profileError } = await supabase
      .from('hotel_staff')
      .select('id, name, hotel_id')
      .eq('user_id', user.id)
      .single()

    if (profileError || !staffProfile) {
      return NextResponse.json({ error: 'Staff profile not found' }, { status: 404 })
    }

    // Parse request body
    const { task_id } = await request.json()
    
    if (!task_id) {
      return NextResponse.json({ error: 'task_id is required' }, { status: 400 })
    }

    // Validate task_id is a valid UUID format to prevent injection
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (typeof task_id !== 'string' || !uuidRegex.test(task_id)) {
      return NextResponse.json({ error: 'Invalid task_id format' }, { status: 400 })
    }

    // Get the task details
    const { data: task, error: taskError } = await supabase
      .from('staff_notes')
      .select('*')
      .eq('id', task_id)
      .single()

    if (taskError || !task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    // Update the task with escalation information
    const { error: updateError } = await supabase
      .from('staff_notes')
      .update({
        is_escalated: true,
        escalated_at: new Date().toISOString(),
        escalated_by_staff_id: staffProfile.id,
        escalated_by_name: staffProfile.name,
        priority: 'high', // Escalated tasks become high priority
      })
      .eq('id', task_id)

    if (updateError) {
      console.error('Error escalating task:', updateError)
      return NextResponse.json({ error: 'Failed to escalate task' }, { status: 500 })
    }

    // Call the consolidated notification Edge Function
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (supabaseUrl) {
      try {
        const notifyResponse = await fetch(`${supabaseUrl}/functions/v1/send-new-request-notification`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            type: 'escalation',
            task_id,
            escalated_by_name: staffProfile.name,
          }),
        })
        
        if (!notifyResponse.ok) {
          const errorText = await notifyResponse.text()
          console.warn('Failed to send escalation notifications:', errorText)
        } else {
          const result = await notifyResponse.json()
          console.log('Escalation notifications sent:', result)
        }
      } catch (notifyError) {
        console.warn('Error calling notification function:', notifyError)
        // Don't fail the entire operation if notification fails
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error in escalate route:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

