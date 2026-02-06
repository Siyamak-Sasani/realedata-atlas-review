import { useQuery, useMutation } from '@tanstack/react-query';
import { apiService } from '../services/api';
import { Check, CreditCard, Calendar, AlertCircle, Crown, Sparkles } from 'lucide-react';

export function SubscriptionPage() {
  const { data: subscription, isLoading, refetch } = useQuery({
    queryKey: ['subscription-status'],
    queryFn: () => apiService.getSubscriptionStatus(),
  });

  const createCheckoutMutation = useMutation({
    mutationFn: (planId: number) => apiService.createCheckoutSession(planId),
    onSuccess: (data: any) => {
      if (data.checkout_url) {
        window.location.href = data.checkout_url;
      }
    },
  });

  const cancelSubscriptionMutation = useMutation({
    mutationFn: () => apiService.cancelSubscription(),
    onSuccess: () => {
      refetch();
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-slate-400">Loading subscription...</div>
      </div>
    );
  }

  const sub = subscription?.subscription;
  const isTrialActive = sub?.status === 'trial' && sub?.days_remaining > 0 && !sub?.is_extended_trial;
  const isExtendedTrial = sub?.is_extended_trial && sub?.days_remaining > 0;
  const isTrialExpired = (sub?.status === 'trial' || sub?.status === 'extended_trial') && sub?.days_remaining === 0;
  const isActive = sub?.status === 'active';

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6">
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold ai-gradient-text mb-3">
          Subscription & Billing
        </h1>
        <p className="text-slate-400 text-lg">
          Manage your Property Hub subscription
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Subscription Status Card */}
        <div className="lg:col-span-2">
          <div className="glass-panel p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Crown className="w-6 h-6 text-yellow-400" />
                Current Plan
              </h2>
              {sub?.payment_waived && (
                <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm font-medium border border-green-500/30">
                  Payment Waived
                </span>
              )}
            </div>

            <div className="mb-6">
              <h3 className="text-xl font-semibold text-white mb-2">
                {sub?.plan?.name || 'Professional Plan'}
              </h3>
              <p className="text-3xl font-bold ai-gradient-text">
                ${sub?.plan?.price || 99}
                <span className="text-lg text-slate-400">/month</span>
              </p>
            </div>

            {/* Trial Status Banner */}
            {isTrialActive && (
              <div className="mb-6 p-4 rounded-lg bg-gradient-to-r from-indigo-500/20 to-purple-500/20 border border-indigo-500/30">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-indigo-400 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-semibold text-white mb-1">
                      Free Trial Active
                    </h4>
                    <p className="text-slate-300 text-sm">
                      You have <span className="font-bold text-white">{sub?.days_remaining} days</span> remaining in your free trial
                    </p>
                    <p className="text-slate-400 text-xs mt-1">
                      Trial ends on {new Date(sub?.trial_end_date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Extended Trial (Grace Period) Banner */}
            {isExtendedTrial && (
              <div className="mb-6 p-4 rounded-lg bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-amber-400 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-semibold text-white mb-1">
                      Extended Trial Period
                    </h4>
                    <p className="text-slate-300 text-sm">
                      You have <span className="font-bold text-white">{sub?.days_remaining} days</span> of complimentary access while we set up payments
                    </p>
                    <p className="text-slate-400 text-xs mt-1">
                      Your original 60-day trial has been extended by an additional 30 days
                    </p>
                  </div>
                </div>
              </div>
            )}

            {isTrialExpired && !sub?.payment_waived && (
              <div className="mb-6 p-4 rounded-lg bg-red-500/20 border border-red-500/30">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-400 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-semibold text-white mb-1">
                      Trial Expired
                    </h4>
                    <p className="text-slate-300 text-sm">
                      Your trial period has ended. Subscribe to continue using Property Hub
                    </p>
                  </div>
                </div>
              </div>
            )}

            {isActive && (
              <div className="mb-6 p-4 rounded-lg bg-green-500/20 border border-green-500/30">
                <div className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-green-400 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-semibold text-white mb-1">
                      Active Subscription
                    </h4>
                    <p className="text-slate-300 text-sm">
                      Next billing date: {sub?.next_billing_date ? new Date(sub?.next_billing_date).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Plan Features */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Included Features
              </h4>
              <div className="space-y-2">
                {sub?.plan?.features?.map((feature: string, index: number) => (
                  <div key={index} className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-indigo-400" />
                    <span className="text-slate-300">{feature}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              {(isTrialActive || isTrialExpired) && !sub?.payment_waived && (
                <button
                  onClick={() => createCheckoutMutation.mutate(1)}
                  disabled={createCheckoutMutation.isPending}
                  className="flex-1 btn-glow bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-3 px-6 rounded-lg font-semibold hover:from-indigo-500 hover:to-purple-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <CreditCard className="w-5 h-5" />
                  {createCheckoutMutation.isPending ? 'Processing...' : 'Upgrade to Premium'}
                </button>
              )}
              
              {isActive && sub?.cancel_at_period_end === false && (
                <button
                  onClick={() => {
                    if (confirm('Are you sure you want to cancel your subscription? You will retain access until the end of your billing period.')) {
                      cancelSubscriptionMutation.mutate();
                    }
                  }}
                  disabled={cancelSubscriptionMutation.isPending}
                  className="btn-secondary py-3 px-6 rounded-lg font-semibold"
                >
                  {cancelSubscriptionMutation.isPending ? 'Cancelling...' : 'Cancel Subscription'}
                </button>
              )}
              
              {sub?.cancel_at_period_end && (
                <div className="text-sm text-slate-400 py-2">
                  Subscription will be cancelled on {sub?.next_billing_date ? new Date(sub?.next_billing_date).toLocaleDateString() : 'end of billing period'}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Billing Info Card */}
        <div className="space-y-6">
          <div className="glass-panel p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-400" />
              Billing Information
            </h3>
            
            <div className="space-y-3">
              <div>
                <p className="text-sm text-slate-400">Status</p>
                <p className="text-white font-medium capitalize">{sub?.status || 'Unknown'}</p>
              </div>
              
              {sub?.trial_start_date && (
                <div>
                  <p className="text-sm text-slate-400">Trial Started</p>
                  <p className="text-white font-medium">
                    {new Date(sub.trial_start_date).toLocaleDateString()}
                  </p>
                </div>
              )}
              
              {sub?.subscription_start_date && (
                <div>
                  <p className="text-sm text-slate-400">Subscription Started</p>
                  <p className="text-white font-medium">
                    {new Date(sub.subscription_start_date).toLocaleDateString()}
                  </p>
                </div>
              )}
              
              {sub?.stripe_customer_id && (
                <div>
                  <p className="text-sm text-slate-400">Customer ID</p>
                  <p className="text-white font-mono text-xs">
                    {sub.stripe_customer_id}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Help Card */}
          <div className="glass-panel p-6 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border-indigo-500/30">
            <h3 className="text-lg font-semibold text-white mb-3">
              Need Help?
            </h3>
            <p className="text-sm text-slate-300 mb-4">
              Contact our support team for any billing questions or issues.
            </p>
            <a
              href="mailto:support@propertyhub.ae"
              className="text-indigo-400 hover:text-indigo-300 text-sm font-medium"
            >
              support@propertyhub.ae
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
