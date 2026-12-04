from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from uuid import UUID

from app.core.auth import get_current_user
from app.schemas.communities import (
    CommunityCreate,
    CommunityUpdate,
    JoinRequestReview
)
from app.services.communities import (
    create_community,
    review_join_request,
    get_pending_join_requests,
    get_my_community_permissions,
    remove_community_member,
    get_community_members,
    get_my_communities,
    get_discoverable_communities,
    request_to_join_community,
    get_community_details,
    get_community_library,
    update_community,
    delete_community,
    leave_community,
    appoint_community_admin,
    demote_community_admin,
)
from postgrest.exceptions import APIError

router = APIRouter(prefix="/api/communities", tags=["Communities"])
bearer = HTTPBearer()

@router.post("/")
def create_community_endpoint(
    data: CommunityCreate,
    user= Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    community_id = create_community(
        name= data.name,
        description= data.description,
        access_token= credentials.credentials
    )
    
    return {"community_id": community_id}

@router.patch("/requests/{membership_id}/review")
def review_join_request_endpoint(
    membership_id: UUID,
    data: JoinRequestReview,
    user = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    try:
        review_join_request(
            membership_id= str(membership_id),
            decision= data.decision,
            access_token=credentials.credentials
        )
        return {"message": "Join request reviewed successfully"}
    except APIError as error:
        if error.message == "Pending request not found":
            raise HTTPException(
                status_code=404,
                detail="Pending request not found"
            ) from error
            
        if error.message == "Request could not be updated":
            raise HTTPException(
                status_code=409,
                detail="Request could not be updated"
            ) from error
            
        if error.message == "Not authorized to review requests":
            raise HTTPException(
                status_code=403,
                detail="Not authorized to review requests"
            ) from error
            
        raise

@router.get("/{group_id}/requests")
def get_pending_join_requests_endpoint(
    group_id: UUID,
    user = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    try:
        pending_requests = get_pending_join_requests(
            group_id=str(group_id),
            access_token=credentials.credentials
        )
        
        return {"requests": pending_requests}
    except APIError as error:
        if error.message == "Not authorized to view requests":
            raise HTTPException(
                status_code=403,
                detail="Not authorized to view requests"
            ) from error
            
        raise
    
@router.get("/{group_id}/membership/me")
def get_my_community_permissions_endpoint(
    group_id: UUID,
    user=Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    try:
        permissions = get_my_community_permissions(
            group_id=str(group_id),
            access_token=credentials.credentials
        )

        if not permissions:
            raise HTTPException(
                status_code=404,
                detail="Community permissions not found"
            )

        return permissions[0]

    except APIError as error:
        if error.message == "Community not found":
            raise HTTPException(
                status_code=404,
                detail="Community not found"
            ) from error

        if error.message == "Not authenticated":
            raise HTTPException(
                status_code=401,
                detail="Not authenticated"
            ) from error

        raise
    
@router.delete("/{group_id}/members/{user_id}")
def remove_community_member_endpoint(
    group_id: UUID,
    user_id: UUID,
    user=Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    try:
        remove_community_member(
            group_id=str(group_id),
            user_id=str(user_id),
            access_token=credentials.credentials
        )

        return {
            "message": "Community member removed successfully"
        }

    except APIError as error:
        if error.message == "Not authenticated":
            raise HTTPException(
                status_code=401,
                detail="Not authenticated"
            ) from error

        if error.message == "Not authorized to remove members":
            raise HTTPException(
                status_code=403,
                detail="Not authorized to remove members"
            ) from error

        if error.message == "Member not found or removal not allowed":
            raise HTTPException(
                status_code=404,
                detail="Member not found or removal not allowed"
            ) from error

        raise
    
@router.get("/{group_id}/members")
def get_community_members_endpoint(
    group_id: UUID,
    user=Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    members = get_community_members(
        group_id=str(group_id),
        access_token=credentials.credentials
    )

    return {"members": members}

@router.get("/mine")
def get_my_communities_endpoint(
    user=Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    communities = get_my_communities(
        access_token=credentials.credentials
    )

    return {"communities": communities}

@router.get("/discover")
def get_discoverable_communities_endpoint(
    user=Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    communities = get_discoverable_communities(
        access_token=credentials.credentials
    )
    
    return {"communities": communities}

@router.post("/{group_id}/requests", status_code=201)
def request_to_join_community_endpoint(
    group_id: UUID,
    user=Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    try:
        request_to_join_community(
            group_id=str(group_id),
            access_token=credentials.credentials
        )
        
        return {
            "message": "Join request submitted successfully"
        }
    except APIError as error:
        if error.message == "Membership already pending or approved":
            raise HTTPException(
                status_code=409,
                detail="Membership already pending or approved"
            ) from error
            
        if error.message == "Not authenticated":
            raise HTTPException(
                status_code=401,
                detail="Not authenticated"
            ) from error
            
        raise
    
@router.get("/{group_id}")
def get_community_details_endpoint(
    group_id: UUID,
    user=Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    community = get_community_details(
        group_id=str(group_id),
        access_token=credentials.credentials
    )
    
    if community is None:
        raise HTTPException(
            status_code=404,
            detail="Community not found"
        )
        
    return {"community": community}


@router.get("/{group_id}/library")
def get_community_library_endpoint(
    group_id: UUID,
    user=Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    try:
        games = get_community_library(
            group_id=str(group_id),
            access_token=credentials.credentials
        )

        return {"games": games}

    except APIError as error:
        if error.message == "Not authorized to view community library":
            raise HTTPException(
                status_code=403,
                detail=error.message
            ) from error

        if error.message == "Not authenticated":
            raise HTTPException(
                status_code=401,
                detail=error.message
            ) from error

        raise
    
@router.patch("/{group_id}")
def update_community_endpoint(
    group_id: UUID,
    data: CommunityUpdate,
    user=Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    try:
        update_community(
            group_id=str(group_id),
            name=data.name,
            description=data.description,
            access_token=credentials.credentials
        )

        return {
            "message": "Community updated successfully"
        }

    except APIError as error:
        error_status = {
            "Not authenticated": 401,
            "Community not found": 404,
            "Not authorized to update community": 403,
            "Invalid community name": 400,
            "Community description is too long": 400
        }

        status = error_status.get(error.message)

        if status is not None:
            raise HTTPException(
                status_code=status,
                detail=error.message
            ) from error

        raise

@router.delete("/{group_id}")
def delete_community_endpoint(
    group_id: UUID,
    user=Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    try:
        delete_community(
            group_id=str(group_id),
            access_token=credentials.credentials
        )

        return {
            "message": "Community deleted successfully"
        }

    except APIError as error:
        error_status = {
            "Not authenticated": 401,
            "Community not found": 404,
            "Not authorized to delete community": 403
        }

        status = error_status.get(error.message)

        if status is not None:
            raise HTTPException(
                status_code=status,
                detail=error.message
            ) from error

        raise
    

@router.delete("/{group_id}/membership/me")
def leave_community_endpoint(
    group_id: UUID,
    user=Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    try:
        leave_community(
            group_id=str(group_id),
            access_token=credentials.credentials
        )

        return {
            "message": "Community left successfully"
        }

    except APIError as error:
        error_status = {
            "Not authenticated": 401,
            "Community not found": 404,
            "Community owners cannot leave their own community": 403,
            "You are not an approved member of this community": 403
        }

        status = error_status.get(error.message)

        if status is not None:
            raise HTTPException(
                status_code=status,
                detail=error.message
            ) from error

        raise

@router.patch("/{group_id}/members/{user_id}/promote")
def appoint_community_admin_endpoint(
    group_id: UUID,
    user_id: UUID,
    user=Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    try:
        appoint_community_admin(
            group_id=str(group_id),
            user_id=str(user_id),
            access_token=credentials.credentials
        )

        return {
            "message": "Member promoted to admin successfully"
        }

    except APIError as error:
        error_status = {
            "Not authenticated": 401,
            "Only the creator can appoint admins": 403,
            "User must be an approved regular member": 400
        }

        status = error_status.get(error.message)

        if status is not None:
            raise HTTPException(
                status_code=status,
                detail=error.message
            ) from error

        raise
    
@router.patch("/{group_id}/members/{user_id}/demote")
def demote_community_admin_endpoint(
    group_id: UUID,
    user_id: UUID,
    user=Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    try:
        demote_community_admin(
            group_id=str(group_id),
            user_id=str(user_id),
            access_token=credentials.credentials
        )

        return {
            "message": "Admin demoted to member successfully"
        }

    except APIError as error:
        error_status = {
            "Not authenticated": 401,
            "Only the creator can demote admins": 403,
            "User must be an approved admin": 400
        }

        status = error_status.get(error.message)

        if status is not None:
            raise HTTPException(
                status_code=status,
                detail=error.message
            ) from error

        raise




    
    
