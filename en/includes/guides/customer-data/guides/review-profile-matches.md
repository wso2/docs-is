{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Review profile matches

When the {{ cd_name }} finds two profiles that are close but not close enough to unify, it adds the pair to a review queue. An administrator then decides.

Open it from the **Customer Data** page in the Console, under **Review Tasks**.

{% if product_name == "WSO2 Identity Server" %}
To use the API, [get an access token]({{base_path}}/guides/customer-data/use-cases/#get-an-access-token) for an M2M application that is authorized for the **Customer Data Service identity resolution API**. Each request on this page names the scope that it needs.
{% endif %}

## Review a pair

{% set steps %}

1. From the Console, go to **Customer Data** and select **Review Tasks**.
2. The list shows each pair, newest first, with the **Profile**, the **Candidate profile**, and **Actions**.
3. Expand a row to see the evidence — the attributes each rule compared, the values held by both profiles, and what each scored.
4. Choose **Merge** or **Reject**.

{% if product_name == "WSO2 Identity Server" %}
![Review tasks with the attribute comparison expanded]({{base_path}}/assets/img/guides/customer-data/review-tasks.png){: width="auto" style="display: block; margin: 0;"}
{% else %}
<!-- Placeholder: add the Asgardeo screenshot assets/img/guides/customer-data/review-tasks.png -->
{% endif %}

{% endset %}
{% if product_name == "WSO2 Identity Server" %}
=== "Console"

    {{ steps | indent(4) }}

=== "API"

    **List the pending tasks**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -G \
            '{{content.cds.baseUrl}}/cds/api/v1/identity-resolution/review-tasks' \
            -H 'Authorization: Bearer <access_token>' \
            --data-urlencode 'page_size=<number>' \
            --data-urlencode 'profile_id=<profile_id>'
            ```

        === "Sample request"

            ```curl
            curl -G \
            '{{content.cds.baseUrl}}/cds/api/v1/identity-resolution/review-tasks' \
            -H 'Authorization: Bearer <access_token>' \
            --data-urlencode 'profile_id=fc6319fd-b679-4a98-be8d-cc453d346c04'
            ```

        === "Sample response"

            ```json
            {
              "pagination": {
                "count": 1,
                "page_size": 5
              },
              "tasks": [
                {
                  "id": "2d8c8273-fc57-4e7e-b968-48416fe224c6",
                  "incoming_profile_id": "fc6319fd-b679-4a98-be8d-cc453d346c04",
                  "candidate_profile_id": "5fb13cbb-1c62-4a54-9e47-7b2de00c3f9a",
                  "status": "PENDING",
                  "score_breakdown": {
                    "identity_attributes.displayName": 0.9
                  },
                  "explanation": {
                    "rules": [
                      {
                        "rule_id": "45d7538b-655e-446e-9f08-8091c4beee77",
                        "rule_name": "Email exact",
                        "property_name": "identity_attributes.emailaddress",
                        "attribute_type": "EMAIL",
                        "unification_method": "deterministic",
                        "priority": 1,
                        "match_strength": "HIGH",
                        "mismatch_strength": "LOW",
                        "verdict": "UNKNOWN"
                      },
                      {
                        "rule_id": "e0b2c8f3-a873-4a6e-a6d6-d9428902a39c",
                        "rule_name": "Name tolerant",
                        "property_name": "identity_attributes.displayName",
                        "attribute_type": "NAME",
                        "unification_method": "fuzzy",
                        "priority": 2,
                        "match_strength": "LOW",
                        "mismatch_strength": "MEDIUM",
                        "score": 0.9,
                        "verdict": "AGREE",
                        "primary": true
                      }
                    ],
                    "reasons": [
                      {
                        "code": "BELOW_AUTO_MERGE_THRESHOLD",
                        "rule_ids": ["e0b2c8f3-a873-4a6e-a6d6-d9428902a39c"],
                        "threshold": 1
                      },
                      {
                        "code": "WEAK_SOLE_EVIDENCE",
                        "rule_ids": ["e0b2c8f3-a873-4a6e-a6d6-d9428902a39c"]
                      }
                    ]
                  },
                  "created_at": "2026-12-07T17:18:29Z"
                }
              ]
            }
            ```

    In the sample, a profile with the display name `Emely Jonson` was held for review against a profile named `Emily Johnson`. The sample response is shortened to two of the rules that were compared.

    The response lists the pending tasks, newest first, 5 at a time by default. Add `page_size=<number>` to the query to list up to 200. Each task names the two profiles, `incoming_profile_id` and `candidate_profile_id`, with the score of each rule in `score_breakdown`. The task's `explanation` lists the rules compared, with each rule's score and verdict, and `reasons` gives codes for why the pair was held for review, such as `DISCRIMINATING_MISMATCH` or `WEAK_SOLE_EVIDENCE`. A task doesn't return a single match score for the pair.

    Add `profile_id=<profile_id>` to the query to list only the tasks raised for that profile, where the profile is the `incoming_profile_id`. These tasks are listed highest score first.

    **Decide on a task**

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/identity-resolution/review-tasks/<task_id>/resolve' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "decision": "<APPROVED|REJECTED>",
              "notes": "<notes>"
            }'
            ```

        === "Sample request (merge)"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/identity-resolution/review-tasks/2d8c8273-fc57-4e7e-b968-48416fe224c6/resolve' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "decision": "APPROVED",
              "notes": "Same customer, verified by Seattle store"
            }'
            ```

        === "Sample response (merge)"

            ```json
            {
              "message": "Review task 2d8c8273-fc57-4e7e-b968-48416fe224c6 approved",
              "status": "success"
            }
            ```

        === "Sample request (reject)"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/identity-resolution/review-tasks/2edb372c-6ae5-4d4d-a6a8-2d7c7e8ea476/resolve' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "decision": "REJECTED",
              "notes": "Different customers: Dallas and Chicago accounts"
            }'
            ```

        === "Sample response (reject)"

            ```json
            {
              "message": "Review task 2edb372c-6ae5-4d4d-a6a8-2d7c7e8ea476 rejected",
              "status": "success"
            }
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
| --- | --- |
| **Merge** | The two profiles are unified, exactly as an automatic unification would. Any other pending task naming either profile is cancelled, since one of them no longer exists on its own. |
| **Reject** | The pair is recorded as two different people. |

## What a rejection remembers

A rejection is a statement about identity, not about the data at the time. Two different people do not become the same person because one of them changed a phone number. A changed attribute is not by itself a reason to ask again.

A rejected pair is put back in front of an administrator only when a later evaluation is materially stronger than the rejected one. It also returns when a rule now agrees that did not agree at the time. This is new evidence the administrator has not seen. The total score does not have to rise for the second case. A score that is the same, lower, or drifts up slightly leaves the rejection standing.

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
