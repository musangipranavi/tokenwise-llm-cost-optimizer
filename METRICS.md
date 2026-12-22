
# TokenWise — Product Metrics

## 1. Purpose

This document defines the key metrics used to evaluate TokenWise product performance, user engagement, recommendation usefulness, and business potential.

The goal is to measure whether users can successfully analyze their LLM workloads and understand potential cost optimizations.

No actual production metrics are claimed in this document.

---

## 2. North Star Metric

### Successful Workload Analyses per Week

The number of workload analyses successfully completed by users each week.

A successful analysis means:
- The user submits at least one valid workload.
- The cost engine completes the calculation.
- The results page displays the cost estimate.

This metric represents meaningful product usage more directly than website visits.

---

## 3. Acquisition Metrics

| Metric | Definition |
|---|---|
| Website visitors | Unique visitors to the landing page |
| Traffic sources | Where visitors originate |
| Landing-page conversion | Percentage of visitors who start a workload |
| Referral traffic | Visitors arriving through shared links |

**Purpose:** Understand how users discover TokenWise.

---

## 4. Activation Metrics

| Metric | Definition |
|---|---|
| Workload starts | Users who begin entering workload information |
| Valid workload submissions | Submissions that pass validation |
| Completed analyses | Workloads successfully processed by the cost engine |
| AI intake usage | Number of plain-English intake attempts |
| Manual intake usage | Number of manually entered workloads |

**Purpose:** Determine whether users reach the product's core value.

---

## 5. Engagement Metrics

| Metric | Definition |
|---|---|
| Analyses per user | Average completed analyses per user |
| Workloads per analysis | Average number of workload lines |
| Report shares | Number of reports shared |
| Recommendation interactions | Views or interactions with recommendations |
| Returning users | Users who return after their first visit |

**Purpose:** Understand whether users find the product useful enough to continue using it.

---

## 6. Optimization Metrics

| Metric | Definition |
|---|---|
| Estimated current spend | Total projected monthly cost before optimization |
| Estimated optimized spend | Projected cost after selected optimizations |
| Estimated savings | Difference between current and optimized cost |
| Model-switching savings | Savings attributed to changing models |
| Caching savings | Savings attributed to prompt caching |
| Batch savings | Savings attributed to batch processing |
| Recommendation coverage | Percentage of workloads with eligible recommendations |

**Important:** These are estimates based on configured pricing and user-provided assumptions. They are not verified reductions in actual production bills.

---

## 7. Conversion Metrics

| Metric | Definition |
|---|---|
| Lead submissions | Number of users submitting the lead form |
| Lead conversion rate | Lead submissions divided by eligible visitors or users |
| Email delivery rate | Percentage of attempted emails successfully delivered |
| Qualified leads | Leads matching the defined target customer profile |

The denominator for each conversion metric should be clearly defined in analytics reporting.

---

## 8. Retention Metrics

| Metric | Definition |
|---|---|
| Day-7 retention | Users returning within seven days |
| Day-30 retention | Users returning within thirty days |
| Weekly active users | Unique active users per week |
| Monthly active users | Unique active users per month |

Retention should be measured using privacy-conscious, consistently defined user identifiers.

---

## 9. Reliability and Quality Metrics

| Metric | Definition |
|---|---|
| Calculation success rate | Successful calculations divided by valid calculation attempts |
| Validation failure rate | Invalid submissions divided by total submissions |
| API error rate | Failed API requests divided by total API requests |
| AI intake fallback rate | AI intake attempts requiring fallback |
| Report generation success | Successfully generated reports divided by report requests |
| Pricing verification coverage | Supported models with verified pricing divided by supported models |

**Purpose:** Monitor correctness, availability, and trustworthiness.

---

## 10. Performance Metrics

Track:

- Landing-page load performance.
- Results-page load performance.
- API response latency.
- Cost calculation execution time.
- Report generation latency.
- Lighthouse performance score.
- Lighthouse accessibility score.
- Lighthouse best-practices score.

Initial quality goals:

| Audit | Target |
|---|---:|
| Lighthouse Performance | 85+ |
| Lighthouse Accessibility | 90+ |
| Lighthouse Best Practices | 90+ |

These are targets, not measured results.

---

## 11. Security and Abuse Metrics

Monitor:

- Rate-limit rejections.
- Invalid input attempts.
- AI intake spending.
- Daily AI spending-cap utilization.
- Suspicious repeated requests.
- Unauthorized report access attempts.

Avoid collecting unnecessary personal information in analytics.

---

## 12. Initial Measurement Plan

### Before Public Launch
- Verify calculation correctness.
- Test API error handling.
- Validate report generation.
- Confirm rate limiting.
- Establish baseline performance measurements.

### During Early Access
- Measure workload submissions.
- Observe completion and abandonment rates.
- Collect recommendation feedback.
- Identify common validation errors.
- Gather genuine user feedback.

### After Launch
- Monitor retention.
- Evaluate lead conversion.
- Review infrastructure and AI costs.
- Compare estimated savings with customer-reported outcomes where available.

---

## 13. Current Measurement Status

| Area | Status |
|---|---|
| Local automated tests | 22 tests passed on 21 December 2026 |
| TypeScript type checking | Passed locally |
| ESLint | Passed locally |
| Production analytics | Not yet verified |
| Customer retention | No verified data |
| Revenue and conversion | No verified data |
| Lighthouse scores | Not yet measured |
| Real-world customer savings | Not yet validated |

---

## 14. Guiding Principle

TokenWise should optimize for trustworthy and useful workload analysis rather than impressive but unsupported savings claims.

Every reported metric should have a clear definition, reliable data source, and reproducible measurement method.
