'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'

const resetSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address'),
})

type ResetFormValues = z.infer<typeof resetSchema>

export function ResetRequestForm() {
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const supabase = createClient()

  const form = useForm<ResetFormValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: {
      email: '',
    },
  })

  const handleReset = async (values: ResetFormValues) => {    

    setIsLoading(true)

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo: `${window.location.origin}/auth/callback`,
      })

      // Always show success message to prevent user enumeration
      // Don't reveal whether the email exists or not
      setIsSuccess(true)
      
      // Log errors for debugging, but don't expose to user
      if (error && !error.message.includes('rate limit')) {
        console.error('Password reset error:', error)
      }
    } catch (error) {
      // Generic success message even on errors
      setIsSuccess(true)
      console.error('Password reset error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (isSuccess) {
    return (
      <div className="w-full max-w-md mx-auto animate-fade-in">
        <div className="text-center mb-8">
          <h1 className="font-bold text-xl mb-2 relative inline-block">
            Check your email
            <span className="absolute bottom-0 left-0 w-full h-0.5 bg-gradient-to-r from-[#3b82f6] to-transparent opacity-60"></span>
          </h1>
          <p className="text-muted-foreground text-sm mt-2">
              The email may take a few minutes to arrive. Please check your spam folder if you don&apos;t see it.
            </p>
        </div>

        <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-8 shadow-xl animate-slide-up">
          <div className="mb-6">
            <p className="text-center">
              If an account exists with this email address, you will receive password reset instructions shortly.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <Link href="/login" className="w-full">
              <Button variant="ghost" className="w-full">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to login
              </Button>
            </Link>
          </div>
        </div>

        <style jsx>{`
          @keyframes fade-in {
            from {
              opacity: 0;
              transform: translateY(10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @keyframes slide-up {
            from {
              opacity: 0;
              transform: translateY(20px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          .animate-fade-in {
            animation: fade-in 0.6s ease-out;
          }

          .animate-slide-up {
            animation: slide-up 0.8s ease-out 0.2s both;
          }
        `}</style>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md mx-auto animate-fade-in">
      <div className="text-center mb-8">
        <h1 className="font-bold text-2xl mb-2 relative inline-block">
          Reset Password
          <span className="absolute bottom-0 left-0 w-full h-0.5 bg-gradient-to-r from-[#3b82f6] to-transparent opacity-60"></span>
        </h1>
        <p className="text-muted-foreground text-sm mt-2">
          Enter your email address and we&apos;ll send you instructions to reset your password
        </p>
      </div>

      <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-8 shadow-xl animate-slide-up">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleReset)} className="space-y-6">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Address</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="you@example.com"
                      autoComplete="email"
                      disabled={isLoading}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-3">
              <Button
                type="submit"
                className="w-full h-12 bg-[#3b82f6] hover:bg-[#2563eb] text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Sending instructions...
                  </>
                ) : (
                  'Send reset instructions'
                )}
              </Button>

              <Link href="/login" className="block">
                <Button variant="ghost" className="w-full" type="button">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to login
                </Button>
              </Link>
            </div>
          </form>
        </Form>
      </div>

      <style jsx>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slide-up {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fade-in {
          animation: fade-in 0.6s ease-out;
        }

        .animate-slide-up {
          animation: slide-up 0.8s ease-out 0.2s both;
        }
      `}</style>
    </div>
  )
}

