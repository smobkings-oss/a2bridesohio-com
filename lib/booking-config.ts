// Payment-first rollout stays off until production Stripe, webhook and database tests pass.
export function prepayEnabled(){return process.env.A2B_PREPAY_ENABLED==='true'&&!!process.env.STRIPE_SECRET_KEY&&!!process.env.STRIPE_WEBHOOK_SECRET;}
