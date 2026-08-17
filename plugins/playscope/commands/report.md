---
description: Aggregate a PlayScope error report for a version or time window
argument-hint: [app version] [window, e.g. 7d]
---

Build a PlayScope error report for: $ARGUMENTS

Follow the `playscope-report` skill.

Interpret the arguments loosely: a version string (`1.4.2`) sets the target
version and makes the baseline the previous version with traffic; a duration
(`7d`, `24h`) sets the window. With no arguments, report the last 7 days across
all versions and compare against the 7 days before that.
