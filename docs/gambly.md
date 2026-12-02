# Gambly shared-ticket integration

The existing Alpha Picks card passes its structured selections and slate dates to a server-only adapter. The adapter uses the documented Unabated bet generation/status lifecycle. No model calculations, ticket construction, or existing sportsbook market provider are changed. Requests occur only on click, not for every generated ticket during the daily workflow.

## Activation
1. Create a Free API content partner key (or eligible Enterprise key) at https://tools.unabated.com. Concierge does not include generation.
2. In Vercel project Settings > Environment Variables add `UNABATED_API_KEY` as a server-only sensitive production variable. Never use NEXT_PUBLIC or commit a key.
3. Configure a project-level distributed rate limit for POST /api/gambly before enabling it; the local in-memory limits/cache are per instance and cannot guarantee an account-wide quota. Verify the provider's generation limits.
4. Add `GAMBLY_ENABLED=1` and redeploy. The endpoint uses https://data.unabated.com.
5. Test actual current cards in each supported league, individual selections, exact lines, multi-game parlays, first basket and same-game restrictions. Confirm the returned shareUrl is a Gambly hosted sportsbook selection page and that partner attribution registers.

The provider is authoritative for availability. A full match count is not proof of exact semantic identity. The returned selection details are available for review, and the share link is not shown if no returned book matched every requested leg. Other returned books can be partial. The user selects the sportsbook and reviews the ticket in Gambly; no wager is submitted. UFC and other league/market coverage must be verified with the actual API tier. Returned links must be HTTPS Gambly-hosted URLs; no private sportsbook URLs are manufactured.
