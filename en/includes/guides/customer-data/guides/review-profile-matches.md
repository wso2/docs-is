{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Review profile matches

Where the {{ cd_name }} finds two profiles similar enough to be worth asking about, but not similar enough to unify on its own, it adds the pair to a review queue for an administrator to decide.

Open it from the **Customer Data** page in the Console, under **Review Tasks**.

## Review a pair

{% set steps %}

1. From the Console, go to **Customer Data** and select **Review Tasks**.
2. The list shows each pair, newest first, with the **Profile**, the **Candidate profile**, and **Actions**.
3. Expand a row to see the evidence — the attributes each rule compared, the values held by both profiles, and what each scored.
4. Choose **Merge** or **Reject**.

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    List the pending tasks:

    ```bash
    curl '{{content.cds.baseUrl}}/cds/api/v1/identity-resolution/review-tasks' \
      -H 'Authorization: Bearer <access_token>'
    ```

    The response lists the pending tasks, newest first, 5 at a time by default. Add `page_size=<number>` to the query to list up to 200. Each task names the two profiles, `incoming_profile_id` and `candidate_profile_id`, with the score of each rule in `score_breakdown`. The task's `explanation` lists the rules compared, with each rule's score and verdict, and `reasons` gives codes for why the pair was held for review, such as `DISCRIMINATING_MISMATCH` or `WEAK_SOLE_EVIDENCE`. A task doesn't return a single match score for the pair.

    Add `profile_id=<profile_id>` to the query to list only the tasks raised for that profile, where the profile is the `incoming_profile_id`.

    Decide on a task:

    ```bash
    curl -X POST '{{content.cds.baseUrl}}/cds/api/v1/identity-resolution/review-tasks/<task_id>/resolve' \
      -H 'Authorization: Bearer <access_token>' \
      -H 'Content-Type: application/json' \
      -d '{ "decision": "APPROVED", "notes": "Same customer" }'
    ```

    `APPROVED` is **Merge** and `REJECTED` is **Reject**. `notes` is optional. Any other `decision` returns a `400`. The request returns a `409` when:

    - The task is already resolved.
    - One of the two profiles was merged with another profile after the task was raised. The task is then withdrawn.
    - You approve a pair of profiles that are linked to different users.

    A task ID that doesn't exist returns a `404` with the `CDS-17002` error code, and a task whose profile no longer exists also returns a `404`. Listing needs the `internal_cds_identity_resolution_view` scope, and deciding `internal_cds_identity_resolution_update`.
{% else %}
{{ steps }}
{% endif %}

| Action | Effect |
|---|---|
| **Merge** | The two profiles are unified, exactly as an automatic unification would. Any other pending task naming either profile is cancelled, since one of them no longer exists on its own. |
| **Reject** | The pair is recorded as two different people. |

## What a rejection remembers

A rejection is a statement about identity, not about the data at the time. Two different people do not become the same person because one of them changed a phone number, so an attribute changing is not by itself a reason to ask again.

A rejected pair is put back in front of an administrator only when a later evaluation is materially stronger than the one that was rejected, or when a rule now agrees that did not agree when the pair was rejected — new evidence the administrator has not seen. The overall score does not have to rise for the second case. A score that is the same, lower, or drifts up slightly leaves the rejection standing.

A pair that is put back is always sent for review, never unified automatically, even when its new score reaches the automatic unification threshold. Unifying it then would overturn an administrator's decision without an administrator.

Rejections follow their profiles. A rejection stays on the two profiles the administrator compared. Each side is read as the master profile it now belongs to, so a master profile is checked against the rejections of all its child profiles. Deleting a child profile whose master profile stays moves its rejections onto the master profile. Deleting a master profile together with its child profiles removes their rejections.

## Keeping the queue short

If the queue grows faster than it can be worked through, the matching is too loose for the data:

- Raise the review threshold so that weaker matches are left alone.
- Switch a rule from **Tolerant** to **Exact** where the attribute is an identifier rather than something a person types differently each time.
- Check that the rule's **What this attribute holds** is right. The kind decides how two values are scored and how much an agreement counts. A name matched as **Name** finds at least the candidates that it would find as **Other**. The difference is in the scoring: for example, **Name** ignores word order.

!!! warning
    Both of the first two changes can turn a pair that was sent for review into one that is unified automatically.

    - The review threshold is also the bar a rule has to clear to count as agreeing. Raise it, and a rule that agreed before may no longer agree. The next rule in priority order that does agree then sets the match score. If that rule scores higher, the pair can reach the automatic unification threshold. For example, a tolerant name rule scoring 0.80 stops agreeing when the review threshold moves from 0.75 to 0.85. A lower-priority email rule scoring 1.00 then sets the score.
    - With [Automatically unify exact-rule matches]({{base_path}}/guides/customer-data/guides/configure-matching-confidence/#automatically-unify-exact-rule-matches) selected, an **Exact** rule that agrees unifies the profiles straight away, without the other rules being consulted. A pair held back by a different date of birth while the rule was **Tolerant** is unified once the rule is **Exact**.

## Related

- [Configure matching confidence]({{base_path}}/guides/customer-data/guides/configure-matching-confidence) — the thresholds that decide what reaches this queue.
- [Unification rules]({{base_path}}/guides/customer-data/concepts/unification-rules) — how a match score is arrived at.
{% endif %}
