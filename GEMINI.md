🤖 Project Context: Career Coach & Fraud Detection AI
📌 1. Project Overview
Goal: Một hệ thống hỗ trợ sinh viên tìm việc làm IT, phân tích lộ trình học tập (Career Coach) và nhận diện các tin tuyển dụng lừa đảo (Fraud Detection).

Tech Stack: Laravel 12.x, PostgreSQL (Supabase) + pgvector.

AI Engine: Google Gemini 2.5 Flash thông qua laravel/ai SDK.

Architecture: Service-Repository Pattern với DTO và AI Agents.

🏗️ 2. High-Level Architecture
Controller: Chỉ đảm nhận Validate Request và Response JSON.

Service: Điều phối luồng RAG (Retrieval-Augmented Generation).

Repository: Xử lý các truy vấn Vector Similarity Search (Cosine Distance <=>).

Agents: Đóng gói System Prompts chuyên biệt (Role-play).

DTOs: Chuyển đổi Unstructured JSON từ AI thành Structured Data (PHP Objects).
