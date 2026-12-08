{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Unification rules

**Unification rules** tell the {{ cd_name }} when two separate profiles should be recognized as the same person. Each rule names a profile attribute to compare, what kind of value that attribute holds, and how closely the two values have to agree.

## Rule structure

<!-- vale WSO2-IAM.TooWordy = NO -->
| Field | Description |
| --- | --- |
| `rule_name` | Human-readable name. Also recorded as the reason on a merge. |
| `property_name` | The attribute to compare (e.g. `identity_attributes.emailaddress`) |
| **What this attribute holds** (`attribute_type`) | The kind of value the attribute carries. This decides how values are compared and how much a result counts. |
| **How it is matched** (`unification_method`: `deterministic` or `fuzzy`) | **Exact** — only the same value matches, once dates, phone numbers and identifiers are put in a standard form. **Tolerant** — typos and spelling variations also match. For phone numbers, only different ways of writing the same number match, not typos. |
| `priority` | Lower number = evaluated first. Rules are sorted ascending by priority. |
| `is_active` | Only active rules are evaluated during unification |
<!-- vale WSO2-IAM.TooWordy = YES -->

A rule has these constraints:

- Each rule compares a different attribute. A second rule for the same attribute returns a `409` with the `CDS-12003` error code.
- Each rule has its own priority. A priority that another rule already uses returns a `400` with the `CDS-12004` error code.
- A rule cannot compare `user_id`, an `application_data` attribute, or a `complex` attribute.
- You cannot change the name or the attribute of a rule after you create it.

## What the attribute holds

The kind of value matters even when matching is exact, because it decides how much the result counts.

| Kind | Agreement | Disagreement |
| --- | --- | --- |
| Unique identifier | Merges profiles on its own | Blocks a merge |
| Email address | Merges profiles on its own | Doesn't block a merge, but counts against it — people can have more than one email address |
| Phone number | Merges profiles on its own | Doesn't block a merge, but counts against it |
| Date (e.g. date of birth) | Counts for little — birthdays collide | Blocks a merge |
| Name | Counts for little on its own | Counts against the match |
| Location / address | Counts for little on its own | Doesn't block a merge, but counts against it |
| Other, matched **Exact** | Merges profiles on its own | Doesn't block a merge, but counts against it |
| Other, matched **Tolerant** | Real evidence, but another rule must also agree, unless this rule has the highest priority among your active rules | Doesn't block a merge, but counts against it |

Select **Other** for an attribute that is none of these kinds.

!!! note
    The agreement column applies to **Tolerant** rules, and to **Exact** rules while **Automatically unify exact-rule matches** is cleared. While that setting is selected, which is the default, an **Exact** rule that agrees merges the profiles on its own, whatever the kind of attribute. For example, two profiles with the same name merge under an **Exact** name rule. See [Automatically unify exact-rule matches]({{base_path}}/guides/customer-data/guides/configure-matching-confidence/#automatically-unify-exact-rule-matches).

Dates, phone numbers and identifiers are also tidied into a standard form before comparison, so the same date written two ways still matches, and `ABC123` and `abc123` match as unique identifiers. Names, email addresses and locations matched exactly must be identical character for character.

!!! note
    **Tolerant** matching is available for names, email addresses, phone numbers, locations and other free text. Unique identifiers and dates are always compared exactly, because a difference there means a different person. {% if product_name == "WSO2 Identity Server" %}**Tolerant** is offered only while tolerant matching is turned on for the deployment. See [Configure tolerant matching]({{base_path}}/guides/customer-data/guides/configure-tolerant-matching).{% endif %}

---

## How rules are evaluated

When a profile is created or updated with a user ID, or with a value that an active rule compares, the service queues it for unification. Every active rule is evaluated for each candidate pair, and the results are combined into one decision:

1. Each rule compares its attribute and reports a score between 0 and 1. A rule has no say where either profile is missing the value, or where the value identifies nobody — a placeholder address such as `noreply@example.com`, for example.
2. Walking the rules in priority order, the first rule whose score is high enough to count as agreeing sets the match score for the pair.
3. The remaining rules may object. A disagreement on an attribute that blocks a merge — a different date of birth, a different unique identifier — holds the pair back for review even when another rule agrees.
4. A single agreeing rule merges profiles on its own only where the table above says that its kind of attribute merges profiles on its own. A shared name alone is sent for review rather than merged. Even an attribute that identifies a person goes to review when 50 or more profiles in the organization share the matched value.

Steps 3 and 4 do not apply in two cases. One is when the rule from step 2 is a unique identifier that matches exactly. The other is when any **Exact** rule agrees while **Automatically unify exact-rule matches** is selected (the default). The profiles are then unified straight away, without the other rules being consulted.

The match score is then compared against the thresholds described in [Configure matching confidence]({{base_path}}/guides/customer-data/guides/configure-matching-confidence) to decide between merging automatically, sending the pair for review, or doing nothing.

Rules are evaluated **after** the system level `userId` match. If two profiles share the same `userId`, they are always merged regardless of any rules. Profiles linked to different users are never merged, whatever the rules say.

The service compares a profile only with the profiles that share a value an active rule compares. For a **Tolerant** rule, profiles also become candidates when their values share an index entry, such as how a name sounds. Values that differ by a typo still meet this way. A value that more than 100 profiles in the organization share is not used to find such profiles, for any rule. A value that common does not identify one person, so the service neither merges nor sends for review the profiles that share only that value. The `userId` match does not depend on rule values, so profiles that share a `userId` still merge.{% if product_name == "WSO2 Identity Server" %} See [Configure tolerant matching]({{base_path}}/guides/customer-data/guides/configure-tolerant-matching/#how-candidates-are-found).{% endif %}

---

## Priority guidance

- Assign **lower** priority numbers to high-confidence identifiers (e.g. `identity_attributes.emailaddress` at priority 1).
- Assign **higher** priority numbers to weaker signals (e.g. `traits.phone` at priority 10).
- Leave gaps between priorities (e.g. 10, 20, 30) so new rules can be inserted without reordering.
- Priority decides which signal is preferred when more than one rule agrees. It does not make a weak signal strong: an organization whose only rule is a tolerant name match still sends those pairs for review.

## Related

- [Manage unification rules]({{base_path}}/guides/customer-data/guides/manage-unification-rules)
- [Configure matching confidence]({{base_path}}/guides/customer-data/guides/configure-matching-confidence)
- [Review profile matches]({{base_path}}/guides/customer-data/guides/review-profile-matches)
- [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes)
- [Customer data best practices]({{base_path}}/guides/customer-data/guides/best-practices)
{% endif %}
