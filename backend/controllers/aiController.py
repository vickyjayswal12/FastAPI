from pydantic import BaseModel, Field
from fastapi import Response, status
import httpx

from utils.ai import generate_todo_from_hint
from utils.logger import logger


class AiTodoHint(BaseModel):
    hint: str = Field(..., min_length=3, max_length=500)


async def generateTodoFromHint(payload: AiTodoHint, response: Response):
    try:
        data = await generate_todo_from_hint(payload.hint)
        response.status_code = status.HTTP_200_OK
        return {"data": data}
    except ValueError as e:
        logger.warning("AI generate todo validation: %s", e)
        response.status_code = status.HTTP_400_BAD_REQUEST
        return {"error": str(e)}
    except httpx.TimeoutException:
        response.status_code = status.HTTP_504_GATEWAY_TIMEOUT
        return {"error": "AI request timed out. Try again."}
    except httpx.HTTPError as e:
        logger.error("AI HTTP error: %s", e)
        response.status_code = status.HTTP_502_BAD_GATEWAY
        return {"error": "Could not reach AI service"}
    except Exception as e:
        logger.error("AI generate todo error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": "Failed to generate todo with AI"}
