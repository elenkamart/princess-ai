from typing import Literal

from pydantic import BaseModel, Field


class TryOnRequest(BaseModel):
    look_id: str = Field(min_length=1, max_length=40, description="Look id, e.g. 'emerald'.")
    photo: str = Field(
        min_length=32,
        description="The user's photo as a data URL: data:image/jpeg;base64,...",
    )
    height_cm: int | None = Field(default=None, ge=120, le=220, description="The user's height, used to scale garment lengths.")
    size: Literal["XS", "S", "M", "L", "XL", "XXL", "XXXL"] | None = Field(default=None, description="The user's usual clothing size.")


class TryOnResponse(BaseModel):
    look_id: str
    image: str = Field(description="Generated image as a data URL.")
    credits: int | None = Field(default=None, description="Try-ons left after this one.")
