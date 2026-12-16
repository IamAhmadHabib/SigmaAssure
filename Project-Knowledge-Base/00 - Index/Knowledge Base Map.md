---
status: current
last-updated: 2026-12-16
tags:
  - sigmaassure
  - index
  - navigation
---

# Knowledge Base Map

[[Home]] is the entry point. Read [[Current Project State]], [[Pending Tasks]] and [[Session Handover]] before opening component notes. Obsidian builds backlinks and its graph from these links and the relevant links between notes.

## Project root

- Current documents in **Reports/** and local baselines in **Resources/Archive/** are linked from [[Project Scope]]. **Resources/** also holds planning and design material.
- Root **AGENTS.md**, **CLAUDE.md**, **GEMINI.md** and **.cursor/rules/sigmaassure.mdc** provide agent entry points. [[Documentation Governance]] explains their workflow.
- [Code](../../Code/README.md) contains **backend/** for FastAPI, **fixtures/** for examples and the Windows launcher. [[System Architecture]] explains how these fit together. Local databases and tools remain in **data/**.
- **Code/scripts/** contains the validator and its tests. **.github/workflows/knowledge-base.yml** configures hosted checks. [[Development Setup]] records the local commands.
- **Code/lab/m03/** contains the host-side guest run controller and lab setup. [[Windows Lab Controller]] owns its documentation.
- **Code/frontend/** contains Overview, the Rule Library and Rule Studio. [[Frontend Architecture]] links the implementation and [[Rule Engineering Studio]] describes authoring, duplication and review.

## Index

- [[Documentation Governance]]
- [[Home]]
- [[Project Context]]

## Project Definition

- [[Objectives]]
- [[Project Overview]]
- [[Project Scope]]

## Requirements

- [[Functional Requirements]]
- [[Non-Functional Requirements]]
- [[Use Cases]]

## Architecture

- [[API Architecture]]
- [[Backend Architecture]]
- [[Database Design]]
- [[Frontend Architecture]]
- [[System Architecture]]
- [[Technology Stack]]

## Modules

- [[AI Integration]]
- [[Change Assessment]]
- [[Module Overview]]
- [[Offline Detection Runs]]
- [[Rule Engineering Studio]]
- [[Windows Lab Controller]]

## Security

- [[Access Control]]
- [[Security Architecture]]
- [[Threat Model]]

## Development

- [[Coding Standards]]
- [[Development Setup]]
- [[Implementation Roadmap]]
- [[Risk Assessment]]

## Testing

- [[Feature Map and Manual Test Guide]]
- [[Test Cases]]
- [[Testing Strategy]]

## Decisions

- [[Architecture Decision Records]]
- [[Decision Index]]

## Project Memory

- [[Changelog]]
- [[Current Project State]]
- [[Known Issues]]
- [[Meeting Notes]]
- [[Pending Tasks]]
- [[Progress Log]]
- [[Session Handover]]

## Research

- [[References]]
- [[Research Notes]]
