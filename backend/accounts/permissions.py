from rest_framework.permissions import BasePermission


class IsJobSeeker(BasePermission):
    """Allow access only to authenticated users with the JOB_SEEKER role."""

    message = 'Only job seeker accounts can access this resource.'

    def has_permission(self, request, view):
        return (
            bool(request.user and request.user.is_authenticated)
            and request.user.is_active
            and request.user.role == 'JOB_SEEKER'
        )


class IsRecruiter(BasePermission):
    """Allow access only to authenticated users with the RECRUITER role."""

    message = 'Only recruiter accounts can access this resource.'

    def has_permission(self, request, view):
        return (
            bool(request.user and request.user.is_authenticated)
            and request.user.is_active
            and request.user.role == 'RECRUITER'
        )


class IsApprovedRecruiter(BasePermission):
    """Allow access only to active recruiters whose approval status is not rejected."""

    message = 'Your recruiter account is not approved for this action.'

    def has_permission(self, request, view):
        if not (
            request.user
            and request.user.is_authenticated
            and request.user.is_active
            and request.user.role == 'RECRUITER'
        ):
            return False
        profile = getattr(request.user, 'recruiter_profile', None)
        return profile is not None and profile.approval_status == 'APPROVED'


class IsAdminRole(BasePermission):
    """Allow access only to authenticated administrators."""

    message = 'Administrator privileges are required to access this resource.'

    def has_permission(self, request, view):
        return (
            bool(request.user and request.user.is_authenticated)
            and request.user.is_active
            and (request.user.role == 'ADMIN' or request.user.is_superuser)
        )
