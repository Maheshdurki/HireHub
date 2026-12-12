from django.utils.text import slugify

from .models import Skill


def sync_skills_from_names(skill_names):
    """Normalize a list of skill strings into Skill model instances."""
    if not skill_names:
        return []
    seen = set()
    skill_objects = []
    for raw in skill_names:
        if not isinstance(raw, str):
            continue
        cleaned = ' '.join(raw.strip().split())
        if not cleaned:
            continue
        slug = slugify(cleaned)[:90]
        if not slug or slug in seen:
            continue
        seen.add(slug)
        skill = Skill.objects.filter(slug=slug).first()
        if not skill:
            skill, _ = Skill.objects.get_or_create(
                name__iexact=cleaned,
                defaults={'name': cleaned[:80], 'slug': slug},
            )
        skill_objects.append(skill)
    return skill_objects
