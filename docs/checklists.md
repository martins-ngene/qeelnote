# Qeelnote: Checklists

A ticked item is in the code and covered by the automated tests or the review gates, or was done during the demo. An open item still needs work or a check by hand.

## Build quality
- [x] Backend calls check their input and return clear error codes
- [x] Tests for status rules, the text filter, AI answers, review rules and the AI budget
- [ ] Final review of the permission scopes

## Trust and privacy
- [x] No decision becomes active without a person confirming it
- [x] Source quotes on decisions are hidden from people who can't open the source
- [x] AI suggestions are always labelled
- [x] Only Forge LLMs, with no external network access declared
- [ ] Source sentences in the suggestions inbox follow the reader's permissions
- [ ] Settings can be changed by admins only

## QA on a fresh site
- [ ] Install from the link
- [ ] Scan, suggest, confirm, ask, conflict and review
- [ ] A user without access to a page can't see a decision's quote from it
- [ ] A page with 50 or more paragraphs stays within the budget
- [ ] Empty screens on a new site
- [ ] Light and dark themes

## Devpost
- [x] Demo video made
- [ ] Video uploaded to YouTube
- [ ] Project submitted
