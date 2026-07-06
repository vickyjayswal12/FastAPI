from pydantic import BaseModel
from fastapi import Response, status, Request, HTTPException
from mysql.connector import Error, IntegrityError
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database.database import close_db, get_connection
from utils.auth import encryptPass, decryptPass, generateAccessToken, generateRefreshToken, verifyToken

from database.orm import SessionLocal
from utils.logger import logger
from database.models.user import User

def _get_db() -> Session:
    return SessionLocal()


class RegisterUser(BaseModel):
    username: str
    email: str
    password: str
    role: int

class LoginUser(BaseModel):
    email: str
    password: str


async def register(user : RegisterUser, response: Response):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor()

        hashedPassword = encryptPass(user.password)
        cursor.execute(
            "INSERT INTO users (username, email, password, role) VALUES ( %s, %s, %s, %s)",
            ( user.username, user.email, hashedPassword, user.role),
        )
        conn.commit()
        print("cursor.lastrowid :", cursor.rowcount)
        response.status_code = status.HTTP_201_CREATED
        return {"id": cursor.lastrowid, "user": user}
    except IntegrityError:
        response.status_code = status.HTTP_409_CONFLICT
        return {"error": "User with this email already exists"}
    except Error as e:
        print("Error:", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        close_db(cursor, conn)

# async def login(LoginUser : LoginUser, response: Response):
#     conn = None
#     cursor = None
#     try:
#         conn = get_connection()
#         cursor = conn.cursor(dictionary=True)
#         cursor.execute("SELECT * FROM users WHERE email = %s", (LoginUser.email,))
#         user = cursor.fetchone()
#         print("user :", user,type(user))
#         if user:
#             if decryptPass(LoginUser.password, user['password']):
#                 response.status_code = status.HTTP_200_OK
#                 accessToken = generateAccessToken(user) # generate token for the user
#                 refreshToken = generateRefreshToken(user) # generate refresh token for the user

#                 response.set_cookie(
#                     key="refresh_token",
#                     value=refreshToken,
#                     httponly=True,
#                     secure=False,      # True in production HTTPS
#                     samesite="lax",
#                     max_age=7 * 24 * 60 * 60
#                 )
#                 return {"message": "Login successful", "accessToken": accessToken, "refreshToken": refreshToken}
#             else:
#                 response.status_code = status.HTTP_401_UNAUTHORIZED
#                 return {"error": "Invalid password"}
#         else:
#             response.status_code = status.HTTP_401_UNAUTHORIZED
#             return {"error": "User not found"}
#     except Error as e:
#         print("Error:", e)
#         response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
#         return {"error": str(e)}
#     finally:
#         close_db(cursor, conn)  


async def login(LoginUser: LoginUser, response: Response):
    db = _get_db()
    try:
        print("LoginUser :", LoginUser,type(LoginUser))
        allUsers = db.query(User).all()
        print("allUsers :", allUsers[0],type(allUsers[0]))
        user = db.query(User).filter(User.email == LoginUser.email).first()
        print("user :", user,type(user))
        if not user:
            response.status_code = status.HTTP_401_UNAUTHORIZED
            return {"error": "User not found"}
        print("user :", user,type(user))
        if not decryptPass(LoginUser.password, user.password):
            response.status_code = status.HTTP_401_UNAUTHORIZED
            return {"error": "Invalid password"}

        user_data = user
        accessToken = generateAccessToken(user_data)
        refreshToken = generateRefreshToken(user_data)

        response.set_cookie(
            key="refresh_token",
            value=refreshToken,
            httponly=True,
            secure=False,
            samesite="lax",
            max_age=7 * 24 * 60 * 60,
        )
        response.status_code = status.HTTP_200_OK
        return {
            "message": "Login successful",
            "accessToken": accessToken,
            "refreshToken": refreshToken,
        }
    except SQLAlchemyError as e:
        logger.error("login error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def logout(response: Response):
    response.delete_cookie("refresh_token")
    return {"message": "Logout successful"}

async def refreshToken(request: Request):
    refreshToken = request.cookies.get("refresh_token")
    if not refreshToken:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token not found")
    print("refreshToken :", refreshToken)
    user = verifyToken(refreshToken)
    print("user :", user)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")
    accessToken = generateAccessToken(user)
    return {"accessToken": accessToken}
