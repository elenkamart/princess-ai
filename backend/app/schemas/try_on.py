from pydantic import BaseModel, Field


class TryOnRequest(BaseModel):
    look_id: str = Field(min_length=1, max_length=40, description="Look id, e.g. 'emerald'.")
    photo: str = Field(
        min_length=32,
        description="The user's photo as a data URL: data:image/jpeg;base64,...",
    )


class TryOnResponse(BaseModel):
    look_id: str
    image: str = Field(description="Generated image as a data URL.")
    credits: int | None = Field(default=None, description="Try-ons left after this one.")
