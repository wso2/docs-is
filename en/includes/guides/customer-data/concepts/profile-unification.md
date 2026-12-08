{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Profile unification

**Profile unification** brings the profiles of one person together into a single profile. The {{ cd_name }} unifies two profiles when they belong to the same user, or when its **unification rules** recognize them as the same person.

## How profiles are unified

Two profiles are unified in one of these ways:

- **By user ID.** Profiles that share a `user_id` are always unified. No rule is needed. See [Link a temporary profile to a user]({{base_path}}/guides/customer-data/concepts/profiles/#link-a-temporary-profile-to-a-user).
- **By unification rules.** Profiles without a common user ID are compared with your organization's unification rules. The rules give the pair a match score. Your [matching confidence]({{base_path}}/guides/customer-data/profile-unification/configure-matching-confidence) settings then decide what happens next: the profiles are unified automatically, the pair is sent to an administrator for review, or nothing happens.

When profiles are unified, they are merged into one profile. That profile lists the profiles merged into it in `merged_from`, and each of them points to it in `merged_to`. Which profile remains depends on the kind of profiles. See [Temporary and permanent profiles]({{base_path}}/guides/customer-data/concepts/profiles#temporary-and-permanent-profiles).

## Unification rules

Each unification rule names a profile attribute to compare, what kind of value that attribute holds, and how closely the two values have to agree.

### Rule structure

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

### What the attribute holds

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
    The agreement column applies to **Tolerant** rules, and to **Exact** rules while **Automatically unify exact-rule matches** is cleared. While that setting is selected, which is the default, an **Exact** rule that agrees merges the profiles on its own, whatever the kind of attribute. For example, two profiles with the same name merge under an **Exact** name rule. See [Automatically unify exact-rule matches]({{base_path}}/guides/customer-data/profile-unification/configure-matching-confidence/#automatically-unify-exact-rule-matches).

Dates, phone numbers and identifiers are also tidied into a standard form before comparison, so the same date written two ways still matches, and `ABC123` and `abc123` match as unique identifiers. Names, email addresses and locations matched exactly must be identical character for character.

!!! note
    **Tolerant** matching is available for names, email addresses, phone numbers, locations and other free text. Unique identifiers and dates are always compared exactly, because a difference there means a different person. {% if product_name == "WSO2 Identity Server" %}**Tolerant** is offered only while tolerant matching is turned on for the deployment. See [Turn tolerant matching on]({{base_path}}/guides/customer-data/profile-unification/manage-unification-rules/#turn-tolerant-matching-on).{% endif %}

---

## How rules are evaluated

When a profile is created or updated with a user ID, or with a value that an active rule compares, the service checks it against the active rules. It combines the results into one decision:

- Each rule compares its attribute and gives a score between 0 and 1. A rule has no say where either profile is missing the value, or where the value identifies nobody, such as a placeholder address like `noreply@example.com`.
- The highest-priority rule that agrees sets the match score for the pair.
- A disagreement on an attribute that blocks a merge sends the pair for review, even when another rule agrees. Examples are a different date of birth and a different unique identifier.
- A single agreeing rule merges profiles on its own only where the table above says that its kind of attribute merges profiles on its own. A shared name alone is sent for review rather than merged. So is a match on a value that many profiles in the organization share, even for an attribute that identifies a person.

The last two checks don't apply when the highest-priority rule that agrees is a unique identifier that matches exactly. They also don't apply when an **Exact** rule agrees while **Automatically unify exact-rule matches** is selected (the default). The profiles are then unified straight away.

The match score then decides what happens to the pair. See [What happens to a match](#what-happens-to-a-match).

Rules are evaluated **after** the system level `userId` match. If two profiles share the same `userId`, they are always merged regardless of any rules. Profiles linked to different users are never merged, whatever the rules say.

A value that more than 100 profiles in the organization share is not used for matching, for any rule. A value that common does not identify one person, so the service neither merges nor sends for review the profiles that share only that value. Profiles that share a `userId` still merge.

---

## What happens to a match

The match score of a pair is a number from 0 to 1. Two settings of your organization divide that range:

- **Automatic unification threshold.** When automatic unification is on, a pair that reaches this score is unified without review.
- **Review threshold.** A pair that reaches this score, but doesn't qualify for automatic unification, is sent to an administrator for review. A pair below this score is left alone.

By default:

- Automatic unification is on.
- The automatic unification threshold is 1.00, and the review threshold is 0.75.
- An **Exact** rule that agrees unifies the profiles on its own.

To change these settings, see [Configure matching confidence]({{base_path}}/guides/customer-data/profile-unification/configure-matching-confidence). To decide on the pairs sent for review, see [Review profile matches]({{base_path}}/guides/customer-data/profile-unification/review-profile-matches).

<span id="why-a-match-above-the-threshold-can-go-to-review"></span>

### Why a high-scoring match can go to review

A match that reaches the automatic unification threshold is still sent for review when the other rules give a reason to doubt it:

- A rule on an attribute that blocks a merge disagrees, such as a different date of birth.
- Most of the other rules that can compare the two profiles disagree.
- Only one rule agrees, and its attribute doesn't identify a person on its own, such as a name. A rule on **Other** set to **Tolerant** counts as such a rule unless it's your highest-priority rule.
- Only one rule agrees, and many profiles in the organization share the matched value.

These checks don't apply when the highest-priority rule that agrees is a unique identifier that matches exactly. They also don't apply when an **Exact** rule agrees while **Automatically unify exact-rule matches** is selected.

### Rejected matches

When an administrator rejects a pair, the rejection is a statement about identity, not about the data at the time. Two different people do not become the same person because one of them changed a phone number. A changed attribute is not by itself a reason to ask again.

A rejected pair is put back in front of an administrator only when a later evaluation is materially stronger than the rejected one. It also returns when a rule now agrees that did not agree at the time. This is new evidence the administrator has not seen. The total score does not have to rise for the second case. A score that is the same, lower, or drifts up slightly leaves the rejection standing.

A pair that is put back is always sent for review, never unified automatically, even when its new score reaches the automatic unification threshold. Unifying it then would overturn an administrator's decision without an administrator.

A rejection still applies after either profile merges with another profile.

---

## Priority guidance

- Assign **lower** priority numbers to high-confidence identifiers (e.g. `identity_attributes.emailaddress` at priority 1).
- Assign **higher** priority numbers to weaker signals (e.g. `traits.phone` at priority 10).
- Leave gaps between priorities (e.g. 10, 20, 30) so new rules can be inserted without reordering.
- Priority decides which signal is preferred when more than one rule agrees. It does not make a weak signal strong: an organization whose only rule is a tolerant name match still sends those pairs for review.

## Tolerant matching

A unification rule matched **Exact** finds profiles only when their values are the same. A rule matched **Tolerant**, also called fuzzy matching, also finds profiles whose values differ by a typo, a spelling variation or the way they are written, such as `Jonathan Smith` and `Jonathon Smyth`. Tolerant matching finds duplicates that exact matching misses, at the cost of more matches for an administrator to review.

Tolerant matching also powers [similarity search]({{base_path}}/guides/customer-data/profiles/search-profiles/#search-by-similarity).

### How values are compared

**Tolerant** is offered for the attribute kinds where a difference can still mean the same person. A rule's kind, set in **What this attribute holds**, decides the comparison.

| Kind | Exact | Tolerant |
| --- | --- | --- |
| Name | Identical, character for character. | Ignores case, punctuation and word order, so `Smith, John` matches `John Smith`. Similar spellings and names that sound alike score high. |
| Email address | Identical, character for character. | Ignores case. Treats addresses that reach the same mailbox as identical: a `+tag` before `@`, a trailing dot on the domain, and dots before `@` in Gmail addresses are ignored. Allows typos in the part before `@` and similar domains. The weaker of the two parts decides the score, so the same name at a different company is not a near match. |
| Phone number | The same number in a standard form. | Reads each number every way it can be written: with or without the country code, with a leading `0`, and with `00` for `+`. `+1 512 555 0142` matches `(512) 555-0142` and `001 512 555 0142`. Two numbers either reach the same subscriber or don't, so a phone rule never gives a partial score. |
| Location | Identical. | Expands street abbreviations, such as `St` and `Street`, and compares the words the two values share. |
| Other text | Identical. | Similar spellings score high. |
| Unique identifier, date | Always exact. A difference there means a different person. | Not offered. |

Values that identify nobody are ignored on both sides, whatever the rule. These are:

- Role mailboxes such as `noreply@` and `info@`.
- Reserved domains such as `example.com`.
- Placeholder dates such as `1970-01-01`.
- Phone numbers of one repeated digit or of fewer than seven digits.
- Names of a single character.
- Text such as `N/A`.

### How tolerant matches are decided

A tolerant comparison gives a score between 0 and 1. A pair of profiles is unified or sent for review by the same [matching confidence]({{base_path}}/guides/customer-data/profile-unification/configure-matching-confidence) settings as any other match:

- With the default automatic unification threshold of 1.00, only values that compare as identical are unified automatically. Every other tolerant match at or above the review threshold goes to [review]({{base_path}}/guides/customer-data/profile-unification/review-profile-matches). Lower the automatic unification threshold to let close tolerant matches unify unattended.
- A tolerant match on a name alone is never unified automatically, whatever its score: two different people can have nearly the same name. Another rule, such as an email address, has to agree too.
- A rule that disagrees can hold a tolerant match back for review, for example a different date of birth.

## Related

- [Search profiles]({{base_path}}/guides/customer-data/profiles/search-profiles/)

- [Manage unification rules]({{base_path}}/guides/customer-data/profile-unification/manage-unification-rules)
- [Tolerant matching]({{base_path}}/guides/customer-data/concepts/profile-unification/#tolerant-matching)
- [Configure matching confidence]({{base_path}}/guides/customer-data/profile-unification/configure-matching-confidence)
- [Review profile matches]({{base_path}}/guides/customer-data/profile-unification/review-profile-matches)
- [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes)
- [Customer data best practices]({{base_path}}/guides/customer-data/best-practices)
{% endif %}
