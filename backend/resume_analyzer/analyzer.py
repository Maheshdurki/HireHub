import re

# Curated technical skill taxonomy with aliases for deterministic, transparent matching.
SKILL_ALIASES = {
    'Python': ['python'],
    'Django': ['django'],
    'Django REST Framework': ['django rest framework', 'drf'],
    'Flask': ['flask'],
    'FastAPI': ['fastapi'],
    'React': ['react', 'reactjs', 'react.js'],
    'JavaScript': ['javascript', 'js', 'es6'],
    'TypeScript': ['typescript', 'ts'],
    'HTML5': ['html', 'html5'],
    'CSS3': ['css', 'css3'],
    'Tailwind CSS': ['tailwind', 'tailwindcss'],
    'Bootstrap': ['bootstrap'],
    'Redux': ['redux'],
    'Next.js': ['next.js', 'nextjs'],
    'Node.js': ['node.js', 'nodejs'],
    'Express.js': ['express.js', 'expressjs'],
    'MySQL': ['mysql'],
    'PostgreSQL': ['postgresql', 'postgres'],
    'SQL': ['sql', 'structured query language'],
    'MongoDB': ['mongodb'],
    'Redis': ['redis'],
    'REST API': ['rest api', 'restful api', 'rest apis'],
    'GraphQL': ['graphql'],
    'Java': ['java'],
    'Spring Boot': ['spring boot', 'springboot'],
    'C++': ['c++', 'cpp'],
    'C#': ['c#', 'csharp'],
    'Git': ['git', 'github', 'gitlab'],
    'Docker': ['docker'],
    'Kubernetes': ['kubernetes', 'k8s'],
    'AWS': ['aws', 'amazon web services'],
    'Azure': ['azure'],
    'Google Cloud': ['gcp', 'google cloud'],
    'Linux': ['linux', 'ubuntu'],
    'CI/CD': ['ci/cd', 'cicd', 'github actions', 'jenkins'],
    'Machine Learning': ['machine learning', 'scikit-learn', 'sklearn'],
    'Data Analysis': ['pandas', 'numpy', 'data analysis'],
    'TensorFlow': ['tensorflow'],
    'PyTorch': ['pytorch'],
    'Postman': ['postman'],
    'Unit Testing': ['pytest', 'unit testing', 'unittest', 'jest'],
    'Agile': ['agile', 'scrum'],
}

EDUCATION_KEYWORDS = (
    'b.tech', 'b.e', 'b.sc', 'bca', 'm.tech', 'm.sc', 'mca', 'mba',
    'bachelor', 'master', 'ph.d', 'phd', 'diploma', 'university',
    'college', 'institute of technology', 'degree', 'graduation',
)

EXPERIENCE_KEYWORDS = (
    'experience', 'intern', 'internship', 'engineer', 'developer',
    'analyst', 'architect', 'consultant', 'worked at', 'employment',
    'software', 'years', 'present',
)


def _contains_term(text_lower, term):
    escaped = re.escape(term.lower())
    pattern = rf'(?<![a-z0-9]){escaped}(?![a-z0-9])'
    return re.search(pattern, text_lower) is not None


def extract_skills_from_text(text, extra_skills=None):
    """Extract canonical technical skills found in text using deterministic boundary matching."""
    if not text:
        return []
    text_lower = text.lower()
    detected = []
    seen_lower = set()

    for canonical, aliases in SKILL_ALIASES.items():
        if any(_contains_term(text_lower, alias) for alias in aliases):
            detected.append(canonical)
            seen_lower.add(canonical.lower())

    if extra_skills:
        for skill_name in extra_skills:
            cleaned = skill_name.strip()
            if not cleaned or cleaned.lower() in seen_lower:
                continue
            if _contains_term(text_lower, cleaned):
                detected.append(cleaned)
                seen_lower.add(cleaned.lower())

    return detected


def extract_section_highlights(text):
    """Extract concise education and experience lines from resume text."""
    lines = [line.strip() for line in (text or '').splitlines() if line.strip()]
    education = []
    experience = []

    for line in lines:
        lower = line.lower()
        if len(line) < 4 or len(line) > 180:
            continue
        if any(kw in lower for kw in EDUCATION_KEYWORDS) and line not in education:
            education.append(line)
        elif any(kw in lower for kw in EXPERIENCE_KEYWORDS) and line not in experience:
            experience.append(line)

    return education[:6], experience[:8]


def analyze_resume_against_job(resume_text, required_skills=None, job_description_text=''):
    """
    Compare extracted resume text against job requirements using transparent criteria.
    Returns skills, education/experience highlights, match score, and actionable suggestions.
    """
    target_skills = []
    seen_target = set()

    for skill in (required_skills or []):
        cleaned = skill.strip()
        if cleaned and cleaned.lower() not in seen_target:
            target_skills.append(cleaned)
            seen_target.add(cleaned.lower())

    if job_description_text:
        for detected_jd_skill in extract_skills_from_text(job_description_text):
            if detected_jd_skill.lower() not in seen_target:
                target_skills.append(detected_jd_skill)
                seen_target.add(detected_jd_skill.lower())

    resume_skills = extract_skills_from_text(resume_text, extra_skills=target_skills)
    resume_skills_lower = {s.lower() for s in resume_skills}

    # Check alias equivalence too (e.g. "React" satisfies "ReactJS")
    alias_lookup = {}
    for canonical, aliases in SKILL_ALIASES.items():
        group = {canonical.lower(), *[a.lower() for a in aliases]}
        for item in group:
            alias_lookup[item] = canonical.lower()

    resume_canonical_lower = {alias_lookup.get(s.lower(), s.lower()) for s in resume_skills}

    matching_skills = []
    missing_skills = []
    for target in target_skills:
        target_canon = alias_lookup.get(target.lower(), target.lower())
        if target.lower() in resume_skills_lower or target_canon in resume_canonical_lower:
            matching_skills.append(target)
        else:
            missing_skills.append(target)

    if target_skills:
        match_score = round((len(matching_skills) / len(target_skills)) * 100.0, 1)
    else:
        match_score = 0.0

    education, experience = extract_section_highlights(resume_text)
    suggestions = _build_suggestions(
        resume_text=resume_text,
        matching_skills=matching_skills,
        missing_skills=missing_skills,
        target_skills=target_skills,
        education=education,
        experience=experience,
    )

    return {
        'extracted_skills': resume_skills,
        'extracted_education': education,
        'extracted_experience': experience,
        'target_skills': target_skills,
        'matching_skills': matching_skills,
        'missing_skills': missing_skills,
        'match_score': match_score,
        'suggestions': suggestions,
        'criteria_summary': (
            f'Matched {len(matching_skills)} of {len(target_skills)} required/identified job skills.'
            if target_skills
            else 'No specific technical skill requirements were provided for comparison.'
        ),
        'disclaimer': (
            'This score reflects transparent keyword and skill alignment between your resume '
            'and the job requirements. It does not predict hiring outcomes.'
        ),
    }


def _build_suggestions(resume_text, matching_skills, missing_skills, target_skills, education, experience):
    suggestions = []
    words = (resume_text or '').split()

    if len(words) < 40:
        suggestions.append(
            'Your PDF contains very little extractable text. Ensure it is a text-based PDF (not a scanned image) with clear section headings.'
        )
    elif len(words) < 150:
        suggestions.append(
            'Consider expanding project descriptions and measurable outcomes so recruiters get clear context on your hands-on work.'
        )

    if missing_skills:
        top_missing = ', '.join(missing_skills[:5])
        suggestions.append(
            f'Address missing role skills if you have relevant experience: {top_missing}. Mention concrete projects or coursework where you used them.'
        )
    elif target_skills:
        suggestions.append(
            'All listed technical skills for this role appear in your resume. Strengthen your application by highlighting measurable results and impact.'
        )

    if not education:
        suggestions.append(
            'Include a clearly labeled Education section with degree, institution, and graduation year.'
        )

    if not experience:
        suggestions.append(
            'Add a clear Work Experience or Projects section detailing roles, timelines, and responsibilities.'
        )

    lower_text = (resume_text or '').lower()
    if 'github' not in lower_text and 'linkedin' not in lower_text and 'portfolio' not in lower_text:
        suggestions.append(
            'Adding links to your GitHub, LinkedIn, or portfolio helps technical recruiters verify your work quickly.'
        )

    return suggestions
