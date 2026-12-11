# Demo instructions

| Step | Try | Shows |
|---|---|---|
| 1 Browse | See where house D-1 is listed; switch to **By household** | Members of one house far apart in a part, or in another part, brought together on one card |
| 2 Trace | Read a voter’s trail; select **Back under a new voter ID?** and answer | One box per list, so no earlier status is hidden; a deleted entry matched to a new one for field checking |
| 3 Households | Verify Salma Sheikh; add the missing daughter in D-2 | Field outcomes saved with name and date; earlier answers kept |
| 4 Discrepancies | Filter; decide the second voter ID | Classes built from lists plus observations |
| 5 Hearing | Issue a token; mark a testimony done | Booth counts and a testimony board |
| 6 Follow up | Tick what happened and save | Forms and acknowledgements; response and resolution are proposed |

**Reset the demo** restores the starting data.

## Difference from the working application
The demo is a separate reimplementation written for this showcase. It follows the application's screens, status names and questions, but shares no code, database or service with it. The production code depends on Cloudflare services and real registers, so it was not reused. The demo also brings together features that belong to different areas of the application: for example, the same-person question for a second voter ID exists only in the Uttar Pradesh area, and the lists shown on a voter’s trail differ by area.

The project's volunteer training guide, a practice phone with invented voters, is published separately: https://claude.ai/artifact/7PSptJBHuQbasPwYhr9E4h
