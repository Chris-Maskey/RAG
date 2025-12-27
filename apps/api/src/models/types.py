import pydantic


class RAGChunkAndSrc(pydantic.BaseModel):
    chuncks: list[str]
    source_id: str


class RAGUpsertPayload(pydantic.BaseModel):
    inngested: int


class RAGSearchResult(pydantic.BaseModel):
    contexts: list[str]
    sources: list[str]


class RAGQueryResult(pydantic.BaseModel):
    answer: str
    sources: list[str]
    num_contexts: int
