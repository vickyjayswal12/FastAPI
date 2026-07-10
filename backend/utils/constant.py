ROLE_PERMISSIONS = {
    1: {
        "/todos": ["GET", "POST", "PUT", "DELETE"],
        "/todo": ["GET"],
        "/orm": ["GET", "POST", "PUT", "DELETE"],
        "/ai": ["GET", "POST"],
    },
    2: {
        "/todos": ["GET", "POST"],
        "/todo": ["GET"],
        "/orm": ["GET", "POST"],
        "/ai": ["POST"],
    }
}