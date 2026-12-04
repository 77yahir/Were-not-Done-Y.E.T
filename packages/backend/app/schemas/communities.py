from pydantic import BaseModel, StringConstraints
from typing import Annotated, Literal

class CommunityCreate(BaseModel):
    name: Annotated[
        str,
        StringConstraints(
            strip_whitespace=True,
            min_length=1
        )
    ]
    description: str | None = None
    
class CommunityUpdate(BaseModel):
    name: Annotated[
        str,
        StringConstraints(
            strip_whitespace=True,
            min_length=1,
            max_length=75
        )
    ]

    description: Annotated[
        str,
        StringConstraints(
            strip_whitespace=True,
            max_length=1000
        )
    ] | None = None
    
class JoinRequestReview(BaseModel):
    decision: Literal["approved", "rejected"]
    