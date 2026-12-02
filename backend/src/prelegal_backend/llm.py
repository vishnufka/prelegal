"""Calls to the LLM: gpt-oss-120b via OpenRouter, served by Cerebras, with Structured Outputs."""

import os
from typing import Literal

from pydantic import BaseModel

# Use LiteLLM's bundled model price list rather than downloading it on every start.
os.environ.setdefault("LITELLM_LOCAL_MODEL_COST_MAP", "True")

from litellm import completion  # noqa: E402

MODEL = "openrouter/openai/gpt-oss-120b"
EXTRA_BODY = {"provider": {"order": ["cerebras"]}}


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str


def structured[T: BaseModel](
    system: str,
    messages: list[Message],
    schema: type[T],
    reasoning_effort: Literal["low", "medium", "high"] = "low",
) -> T:
    """Ask the model to continue the conversation, answering in the shape of `schema`."""
    response = completion(
        model=MODEL,
        messages=[{"role": "system", "content": system}, *(m.model_dump() for m in messages)],
        response_format=schema,
        reasoning_effort=reasoning_effort,
        extra_body=EXTRA_BODY,
    )
    return schema.model_validate_json(response.choices[0].message.content)
