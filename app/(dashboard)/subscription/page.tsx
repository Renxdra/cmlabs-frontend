'use client';

import { useEffect, useState } from 'react';
import { 
  Check, 
  Crown, 
  Users, 
  Building2, 
  Target,
  AlertTriangle,
  CreditCard,
  ArrowRight,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { subscriptionApi, SubscriptionPlanData, SubscriptionData } from '@/lib/api';
import { Button, Card, Badge, Loading } from '@/components/ui';
import { useSearchParams } from 'next/navigation';

const formatPrice = (price: number) => {
  if (price === 0) return 'Free';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price);
};

const formatNumber = (num: number) => {
  return new Intl.NumberFormat('id-ID').format(num);
};

export default function SubscriptionPage() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const [plans, setPlans] = useState<SubscriptionPlanData[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'success' | 'failed' | null>(null);

  useEffect(() => {
    // Check for payment status in URL
    const payment = searchParams.get('payment');
    if (payment === 'success') {
      setPaymentStatus('success');
      // Clear the URL parameter
      window.history.replaceState({}, '', '/subscription');
      
      // Poll for subscription updates to ensure webhook has been processed
      let pollCount = 0;
      const maxPolls = 10; // Poll for up to 30 seconds (3 seconds * 10)
      const pollInterval = setInterval(async () => {
        pollCount++;
        try {
          const subRes = await subscriptionApi.getCurrentSubscription();
          setSubscription(subRes.data.data);
          
          // Stop polling if we have an active subscription
          if (subRes.data.data?.hasSubscription) {
            clearInterval(pollInterval);
          }
        } catch (err) {
          console.error('Error polling subscription status:', err);
        }
        
        // Stop polling after max attempts
        if (pollCount >= maxPolls) {
          clearInterval(pollInterval);
        }
      }, 3000); // Poll every 3 seconds
      
      return () => clearInterval(pollInterval);
    } else if (payment === 'failed') {
      setPaymentStatus('failed');
      // Clear the URL parameter
      window.history.replaceState({}, '', '/subscription');
    }
    
    fetchData();
  }, [searchParams]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [plansRes, subRes] = await Promise.all([
        subscriptionApi.getPlans(),
        subscriptionApi.getCurrentSubscription(),
      ]);
      setPlans(plansRes.data.data);
      setSubscription(subRes.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load subscription data');
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (plan: SubscriptionPlanData) => {
    try {
      setProcessing(plan.id);
      setError(null);

      const response = await subscriptionApi.createCheckout(plan.id);
      const data = response.data.data;

      if (data.type === 'free') {
        // Free plan - refresh subscription
        await fetchData();
      } else if (data.invoiceUrl) {
        // Paid plan - redirect to Xendit checkout
        window.location.href = data.invoiceUrl;
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create checkout');
    } finally {
      setProcessing(null);
    }
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel your subscription? You will still have access until the end of your billing period.')) {
      return;
    }

    try {
      setProcessing('cancel');
      await subscriptionApi.cancelSubscription();
      await fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to cancel subscription');
    } finally {
      setProcessing(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loading size="lg" />
      </div>
    );
  }

  const currentPlan = subscription?.hasSubscription ? subscription.plan : null;
  const currentPlanId = currentPlan?.id;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Subscription Plans</h1>
          <p className="text-muted">Choose the plan that fits your needs</p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600">
          {error}
        </div>
      )}

      {/* Payment Status Messages */}
      {paymentStatus === 'success' && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-xl text-green-700 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          <div>
            <p className="font-medium">Payment Successful!</p>
            <p className="text-sm">Your subscription has been activated successfully.</p>
          </div>
        </div>
      )}

      {paymentStatus === 'failed' && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 flex items-center gap-3">
          <XCircle className="w-5 h-5 flex-shrink-0" />
          <div>
            <p className="font-medium">Payment Failed</p>
            <p className="text-sm">Your payment could not be processed. Please try again.</p>
          </div>
        </div>
      )}

      {/* Current Usage */}
      {subscription?.hasSubscription && (
        <Card padding="lg">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Crown className="w-5 h-5 text-primary" />
                Your Current Plan: {currentPlan?.displayName}
              </h2>
              {subscription.subscription?.cancelAtPeriodEnd && (
                <Badge variant="warning">Cancelling at end of period</Badge>
              )}
            </div>
            {!subscription.subscription?.cancelAtPeriodEnd && currentPlan && currentPlan.priceMonthly > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCancel}
                isLoading={processing === 'cancel'}
                className="text-red-600 hover:bg-red-50"
              >
                Cancel Subscription
              </Button>
            )}
          </div>

          {/* Usage Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Users Usage */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-muted" />
                  Users
                </span>
                <span className="font-medium">
                  {formatNumber(subscription.usage.users)} / {formatNumber(subscription.usage.maxUsers)}
                </span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    subscription.usage.users >= subscription.usage.maxUsers
                      ? 'bg-red-500'
                      : subscription.usage.users >= subscription.usage.maxUsers * 0.8
                      ? 'bg-warning'
                      : 'bg-primary'
                  }`}
                  style={{ width: `${Math.min((subscription.usage.users / subscription.usage.maxUsers) * 100, 100)}%` }}
                />
              </div>
            </div>

            {/* Teams Usage */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-muted" />
                  Teams
                </span>
                <span className="font-medium">
                  {formatNumber(subscription.usage.teams)} / {formatNumber(subscription.usage.maxTeams)}
                </span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    subscription.usage.teams >= subscription.usage.maxTeams
                      ? 'bg-red-500'
                      : subscription.usage.teams >= subscription.usage.maxTeams * 0.8
                      ? 'bg-warning'
                      : 'bg-primary'
                  }`}
                  style={{ width: `${Math.min((subscription.usage.teams / subscription.usage.maxTeams) * 100, 100)}%` }}
                />
              </div>
            </div>

            {/* Leads Usage */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-muted" />
                  Leads
                </span>
                <span className="font-medium">
                  {formatNumber(subscription.usage.leads)} / {formatNumber(subscription.usage.maxLeads)}
                </span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    subscription.usage.leads >= subscription.usage.maxLeads
                      ? 'bg-red-500'
                      : subscription.usage.leads >= subscription.usage.maxLeads * 0.8
                      ? 'bg-warning'
                      : 'bg-primary'
                  }`}
                  style={{ width: `${Math.min((subscription.usage.leads / subscription.usage.maxLeads) * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Limit Warnings */}
          {(subscription.usage.users >= subscription.usage.maxUsers * 0.8 ||
            subscription.usage.teams >= subscription.usage.maxTeams * 0.8 ||
            subscription.usage.leads >= subscription.usage.maxLeads * 0.8) && (
            <div className="mt-4 p-3 bg-warning/10 border border-warning/20 rounded-xl flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-warning">You're approaching your limits</p>
                <p className="text-sm text-muted">Upgrade your plan to unlock more features</p>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isCurrentPlan = currentPlanId === plan.id;
          const isPro = plan.name === 'pro';
          const isBusiness = plan.name === 'business';

          return (
            <Card
              key={plan.id}
              variant={isPro ? 'elevated' : 'bordered'}
              padding="lg"
              className={`relative ${
                isPro ? 'border-primary/30 shadow-lg shadow-primary/5' : ''
              }`}
            >
              {/* Popular Badge */}
              {isPro && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge variant="primary">Most Popular</Badge>
                </div>
              )}

              {/* Business Badge */}
              {isBusiness && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white">
                    Best Value
                  </Badge>
                </div>
              )}

              {/* Plan Header */}
              <div className="text-center mb-6">
                <h3 className="text-xl font-bold mb-2">{plan.displayName}</h3>
                <div className="text-3xl font-bold">
                  {formatPrice(plan.priceMonthly)}
                  {plan.priceMonthly > 0 && (
                    <span className="text-sm font-normal text-muted">/month</span>
                  )}
                </div>
                {plan.description && (
                  <p className="text-sm text-muted mt-2">{plan.description}</p>
                )}
              </div>

              {/* Features */}
              <ul className="space-y-3 mb-6">
                <li className="flex items-center gap-3 text-sm">
                  <Users className="w-4 h-4 text-primary" />
                  <span>
                    <strong>{formatNumber(plan.maxUsers)}</strong> users
                  </span>
                </li>
                <li className="flex items-center gap-3 text-sm">
                  <Building2 className="w-4 h-4 text-primary" />
                  <span>
                    <strong>{formatNumber(plan.maxTeams)}</strong> teams
                  </span>
                </li>
                <li className="flex items-center gap-3 text-sm">
                  <Target className="w-4 h-4 text-primary" />
                  <span>
                    <strong>{formatNumber(plan.maxLeads)}</strong> leads
                  </span>
                </li>
                {plan.features && Array.isArray(plan.features) && (
                  <>
                    <div className="border-t border-line my-3" />
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-center gap-3 text-sm">
                        <Check className="w-4 h-4 text-success flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </>
                )}
              </ul>

              {/* Action Button */}
              <Button
                variant={isCurrentPlan ? 'secondary' : isPro ? 'primary' : 'outline'}
                className="w-full"
                isLoading={processing === plan.id}
                disabled={isCurrentPlan}
                onClick={() => handleUpgrade(plan)}
                rightIcon={!isCurrentPlan ? <ArrowRight className="w-4 h-4" /> : undefined}
              >
                {isCurrentPlan
                  ? 'Current Plan'
                  : plan.priceMonthly === 0
                  ? 'Downgrade to Free'
                  : 'Upgrade'}
              </Button>
            </Card>
          );
        })}
      </div>

      {/* Quick Links */}
      <div className="flex items-center justify-center gap-4 pt-4">
        <a href="/billing" className="flex items-center gap-2 text-sm text-muted hover:text-foreground transition-colors">
          <CreditCard className="w-4 h-4" />
          Billing History
        </a>
      </div>
    </div>
  );
}
