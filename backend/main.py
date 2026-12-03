import os
import re
from typing import Literal
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="BriefReady API", version="1.0.0")

configured_origins = os.getenv("ALLOWED_ORIGINS", "")
allow_origins = [origin.strip() for origin in configured_origins.split(",") if origin.strip()] or [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
    "http://localhost:3002",
    "http://127.0.0.1:3002",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class AnalyzeRequest(BaseModel):
    text: str = Field(min_length=10, max_length=30000)

class ConfirmedItem(BaseModel):
    requirement: str
    evidence: str
    category: str

class UnclearItem(BaseModel):
    phrase: str
    reason: str
    clarification_needed: str

class MissingItem(BaseModel):
    field: str
    reason: str
    priority: Literal["high", "medium", "low"]

class VagueItem(BaseModel):
    term: str
    evidence: str
    explanation: str

class BriefSection(BaseModel):
    project_title: str
    project_overview: str
    confirmed_objectives: list[str]
    confirmed_scope: list[str]
    functional_requirements: list[str]
    deliverables: list[str]
    constraints: list[str]
    timeline: str
    responsibilities: str
    acceptance_criteria: str

class RiskItem(BaseModel):
    title: str
    explanation: str
    severity: Literal["high", "medium", "low"]
    evidence: str
    evidence_type: Literal["evidence", "inferred"]

class ScopeGapItem(BaseModel):
    decision: str
    related_confirmed: list[str]
    status: Literal["pending decision", "potential misunderstanding"]

class ReadinessAssessment(BaseModel):
    status: Literal["Not ready", "Needs clarification", "Partially ready"]
    unresolved_count: int
    unresolved_decisions: list[str]
    summary: str

class VersionChange(BaseModel):
    change_type: Literal["added", "removed", "modified"]
    requirement: str
    previous: str | None = None

class VersionCompareRequest(BaseModel):
    original: str = Field(min_length=10, max_length=30000)
    revised: str = Field(min_length=10, max_length=30000)

class VersionCompareResponse(BaseModel):
    added: list[str]
    removed: list[str]
    modified: list[VersionChange]

class AnalysisResponse(BaseModel):
    project_title: str
    confirmed: list[ConfirmedItem]
    unclear: list[UnclearItem]
    missing: list[MissingItem]
    vague_terms: list[VagueItem]
    deliverables: list[str]
    client_questions: list[str]
    generated_brief: BriefSection
    analysis_mode: str
    risks: list[RiskItem] = []
    scope_gaps: list[ScopeGapItem] = []
    readiness: ReadinessAssessment

VAGUE_TERMS = {
    "modern": "Modern is subjective and could refer to visual style, technology, or both.",
    "simple": "Simple is subjective without information about scope or desired complexity.",
    "user-friendly": "User-friendly needs measurable usability goals or target users.",
    "quickly": "Quickly does not establish a specific timeframe.",
    "asap": "ASAP does not establish a verifiable deadline.",
    "advanced": "Advanced is ambiguous because the required level of sophistication is unspecified.",
    "professional": "Professional is subjective and needs concrete visual or quality criteria.",
}


def sentence_parts(text: str) -> list[str]:
    return [p.strip() for p in re.split(r"(?<=[.!?])\s+|\n+", text) if p.strip()]


def rule_fallback(text: str) -> AnalysisResponse:
    sentences = sentence_parts(text)
    confirmed: list[ConfirmedItem] = []
    unclear: list[UnclearItem] = []
    missing: list[MissingItem] = []
    vague_terms: list[VagueItem] = []
    deliverables: list[str] = []

    action_verbs = re.compile(r"\b(build|create|develop|design|implement|make|need|want|require|add|include|integrate|set up|deliver|provide)\b", re.I)
    for sentence in sentences:
        if action_verbs.search(sentence) or re.search(r"\b(must|should|will|has to)\b", sentence, re.I):
            confirmed.append(ConfirmedItem(requirement=sentence, evidence=sentence, category="Explicit request"))
        for term, explanation in VAGUE_TERMS.items():
            if re.search(rf"\b{re.escape(term)}\b", sentence, re.I):
                vague_terms.append(VagueItem(term=term, evidence=sentence, explanation=explanation))
                unclear.append(UnclearItem(phrase=sentence, reason=explanation, clarification_needed=f"What does '{term}' mean in this project?"))

    deliverable_patterns = re.compile(r"\b(website|web app|application|app|landing page|dashboard|api|mobile app|logo|design|prototype|report|database|portal|store|checkout)\b", re.I)
    seen_deliverables = set()
    for sentence in sentences:
        words = deliverable_patterns.findall(sentence)
        for word in words:
            name = word.strip()
            key = name.lower()
            if key not in seen_deliverables:
                seen_deliverables.add(key)
                deliverables.append(name.capitalize())

    lower = text.lower()
    missing_checks = [
        ("Number of pages or screens", "The request does not clearly state the expected quantity.", "medium", r"\b(pages?|screens?)\b"),
        ("Required features", "Specific feature details may be incomplete or unavailable.", "high", r"\b(features?|functionality|requirements?)\b"),
        ("Target audience", "The intended users or audience are not identified.", "medium", r"\b(target audience|users?|customers?|audience)\b"),
        ("Content responsibility", "It is unclear whether the client or provider will supply content.", "medium", r"\b(content|copy|text|images?)\b"),
        ("Deadline", "An explicit delivery date or timeframe is not provided.", "high", r"\b(deadline|delivery date|by |due |timeline|schedule)\b"),
        ("Budget", "An explicit budget or spending limit is not provided.", "low", r"\b(budget|cost|price|pricing)\b"),
        ("Technology preferences", "No technology stack or platform requirement is stated.", "medium", r"\b(react|next\.js|vue|angular|node|python|wordpress|shopify|tech(stack|nology)?|platform)\b"),
        ("Acceptance criteria", "Conditions for successful completion are not explicitly stated.", "high", r"\b(acceptance|success criteria|completion criteria|approved|approval)\b"),
    ]
    for field, reason, priority, pattern in missing_checks:
        relevant = bool(re.search(pattern, lower))
        if field == "Required features":
            relevant = bool(re.search(r"\b(feature|functionality|login|checkout|payment|search|filter|dashboard)\b", lower))
        if field == "Content responsibility":
            relevant = bool(re.search(r"\b(content|copy|text|images?)\b", lower))
        if field == "Number of pages or screens":
            relevant = bool(re.search(r"\b(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+(?:pages?|screens?)\b", lower))
        if not relevant:
            missing.append(MissingItem(field=field, reason=reason, priority=priority))

    questions = []
    priorities = {"Number of pages or screens": 1, "Required features": 2, "Target audience": 3, "Content responsibility": 4, "Deadline": 5, "Budget": 6, "Technology preferences": 7, "Acceptance criteria": 8}
    question_templates = {
        "Number of pages or screens": "How many pages or screens should the project contain?",
        "Required features": "Which specific features are required?",
        "Target audience": "Who is the primary target audience?",
        "Content responsibility": "Who will provide the website or application content?",
        "Deadline": "What is the expected delivery date?",
        "Budget": "What budget or spending limit should be considered?",
        "Technology preferences": "Are there any required technologies or platforms?",
        "Acceptance criteria": "What conditions will define successful completion?",
    }
    for item in missing:
        questions.append(question_templates[item.field])

    title = "Project Brief"
    first = sentences[0] if sentences else "Project request"
    title_match = re.search(r"(?:for|project[: -]+)([^.!?]{3,50})", first, re.I)
    if title_match:
        title = title_match.group(1).strip().title()

    brief_confirmed_objectives = [x.requirement for x in confirmed]
    scope = [x.requirement for x in confirmed] or ["To be confirmed"]
    brief_deliverables = deliverables or ["To be confirmed"]
    brief = BriefSection(
        project_title=title,
        project_overview=first,
        confirmed_objectives=brief_confirmed_objectives or ["To be confirmed"],
        confirmed_scope=scope,
        functional_requirements=[x.requirement for x in confirmed] or ["To be confirmed"],
        deliverables=brief_deliverables,
        constraints=[x.phrase for x in unclear] or ["To be confirmed"],
        timeline="To be confirmed",
        responsibilities="To be confirmed",
        acceptance_criteria="To be confirmed",
    )
    risks: list[RiskItem] = []
    for item in unclear:
        risks.append(RiskItem(title="Ambiguous requirement", explanation=item.reason, severity="medium", evidence=item.phrase, evidence_type="evidence"))
    for item in missing:
        severity: Literal["high", "medium", "low"] = item.priority
        risks.append(RiskItem(title=f"Missing {item.field}", explanation=item.reason, severity=severity, evidence="No supporting statement found in the original request.", evidence_type="inferred"))

    scope_gaps: list[ScopeGapItem] = []
    related = [x.requirement for x in confirmed]
    for item in missing:
        scope_gaps.append(ScopeGapItem(decision=item.field, related_confirmed=related[:3], status="potential misunderstanding" if item.priority == "high" else "pending decision"))

    unresolved = [item.field for item in missing] + [item.phrase for item in unclear]
    readiness = ReadinessAssessment(
        status="Not ready" if any(item.priority == "high" for item in missing) or len(unresolved) >= 5 else "Needs clarification",
        unresolved_count=len(unresolved),
        unresolved_decisions=unresolved[:8],
        summary="The project requires further client decisions before scope, timeline and acceptance conditions can be treated as ready."
    )
    return AnalysisResponse(
        project_title=title,
        confirmed=confirmed,
        unclear=unclear,
        missing=missing,
        vague_terms=vague_terms,
        deliverables=brief_deliverables,
        client_questions=questions,
        generated_brief=brief,
        analysis_mode="rule-based fallback",
        risks=risks,
        scope_gaps=scope_gaps,
        readiness=readiness,
    )


def extract_sentences(text: str) -> list[str]:
    return [sentence.strip() for sentence in sentence_parts(text) if len(sentence.strip()) > 3]


@app.post("/api/compare", response_model=VersionCompareResponse)
def compare_versions(payload: VersionCompareRequest):
    original = extract_sentences(payload.original)
    revised = extract_sentences(payload.revised)
    original_set = {sentence.lower(): sentence for sentence in original}
    revised_set = {sentence.lower(): sentence for sentence in revised}

    added = [sentence for key, sentence in revised_set.items() if key not in original_set]
    removed = [sentence for key, sentence in original_set.items() if key not in revised_set]

    modified: list[VersionChange] = []
    remaining_original = list(original_set.values())
    remaining_revised = list(revised_set.values())
    for old_sentence in remaining_original:
        if old_sentence in removed:
            old_words = set(re.findall(r"[a-z0-9]+", old_sentence.lower()))
            closest = max(
                (candidate for candidate in remaining_revised if candidate not in added),
                key=lambda candidate: len(old_words & set(re.findall(r"[a-z0-9]+", candidate.lower()))),
                default=None,
            )
            if closest:
                modified.append(VersionChange(change_type="modified", requirement=closest, previous=old_sentence))

    return VersionCompareResponse(added=added, removed=removed, modified=modified)


@app.get("/health")
def health():
    return {"status": "ok", "analysis": "rule-based" if not os.getenv("LLM_API_KEY") else "llm-configured"}


@app.post("/api/analyze", response_model=AnalysisResponse)
def analyze(payload: AnalyzeRequest):
    text = payload.text.strip()
    if len(text) < 10:
        raise HTTPException(status_code=422, detail="Please provide at least 10 characters of project context.")
    if len(text) > 30000:
        raise HTTPException(status_code=413, detail="Request exceeds the 30,000 character limit.")
    return rule_fallback(text)
