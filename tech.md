# Screenly - Danh sách Công nghệ & Kiến trúc Kỹ thuật (Tech Stack)

Tài liệu tổng hợp toàn bộ các công nghệ, thư viện, mô hình AI và kiến trúc hệ thống được sử dụng trong dự án **Screenly - AI Resume Screening & Matching Platform**.

---

## 1. Tổng quan Kiến trúc (Architecture Overview)

- **Mô hình kiến trúc**: **Modular Monolith (Package-by-Feature)**.
  - Phân chia module độc lập theo nghiệp vụ: `auth`, `resume`, `jd`, `skill`, `matching`, `screening`, `task`, `ai`, `storage`, `common`.
  - Không phân tầng theo kiểu kỹ thuật truyền thống (`controller/`, `service/`, `impl/` dùng chung), tăng tính đóng gói và dễ chuyển dịch sang Microservices khi cần.
- **Nguyên lý AI & Anti-Hallucination (Hybrid Matching)**:
  - **LLM không được tự ý chấm điểm tùy tiện**: LLM chỉ chịu trách nhiệm (1) trích xuất dữ liệu có cấu trúc từ văn bản không cấu trúc (JSON Schema), (2) tạo bản tóm tắt và lời khuyên dựa trên bằng chứng dữ liệu có sẵn.
  - **Chấm điểm bằng Code Deterministic**: 100% thuật toán chấm điểm, so khớp kỹ năng và xếp hạng ứng viên được thực thi bằng logic code thuần túy của `ScoringEngine` (đảm bảo tính minh bạch, nhất quán và có thể giải trình được).

---

## 2. Backend Tech Stack

### 2.1. Nền tảng cốt lõi (Core Runtime & Framework)
| Công nghệ | Phiên bản | Mục đích & Chi tiết |
| :--- | :--- | :--- |
| **Java** | **21 LTS** | Ngôn ngữ chính, sử dụng các tính năng hiện đại: Virtual Threads, Records, Pattern Matching, Sequenced Collections. |
| **Spring Boot** | **4.1.1** | Framework backend chính. |
| **Spring Web** | 4.1.1 | Xây dựng RESTful API chuẩn hóa, non-blocking servlet engine. |
| **Spring Data JPA** | 4.1.1 | Quản lý truy cập dữ liệu, Repository pattern, ORM mapping. |
| **Spring Security** | 6.x | Phân quyền dựa trên Role (`CANDIDATE`, `RECRUITER`, `ADMIN`), Stateless authentication. |
| **Jakarta Validation** | Hibernate Validator | Kiểm tra tính hợp lệ dữ liệu đầu vào (DTO request validation). |
| **Spring Boot Actuator** | 4.1.1 | Giám sát trạng thái ứng dụng, metrics, health check endpoints (`/actuator/health`). |

### 2.2. Cơ sở dữ liệu & Lưu trữ (Database & Caching)
| Công nghệ | Phiên bản | Mục đích & Chi tiết |
| :--- | :--- | :--- |
| **MySQL** | **8.4 LTS** | Hệ quản trị cơ sở dữ liệu quan hệ chính (`InnoDB`, `utf8mb4`, lưu trữ dữ liệu JSON có index). |
| **Flyway Migration** | 10.x | Quản trị phiên bản schema cơ sở dữ liệu (`V1__init_schema.sql`, `V2__seed_skills_data.sql`). |
| **HikariCP** | Tích hợp | Connection pool hiệu năng cao cho kết nối cơ sở dữ liệu. |
| **Redis / Redis Stack** | Latest | Cache kết quả phân tích, rate limiting, và lưu trữ vector embeddings (`Redis VectorStore`). |

### 2.3. Xử lý File & Trích xuất nội dung (Document Processing)
| Công nghệ | Phiên bản | Mục đích & Chi tiết |
| :--- | :--- | :--- |
| **Apache Tika** | **2.9.2** | Trích xuất văn bản thô chuẩn xác từ các định dạng CV phổ biến: `.pdf`, `.docx`, `.doc`. |
| **Spring AI Tika Reader**| 2.0.1 | Đọc và đóng gói tài liệu vào luồng xử lý của Spring AI. |
| **OpenCSV** | **5.9** | Xuất báo cáo kết quả lọc và xếp hạng ứng viên ra định dạng CSV cho nhà tuyển dụng. |

### 2.4. Xác thực & Bảo mật (Security & JWT)
| Công nghệ | Phiên bản | Mục đích & Chi tiết |
| :--- | :--- | :--- |
| **JJWT (Java JWT)** | **0.11.5** | Tạo và xác thực JSON Web Token (`jjwt-api`, `jjwt-impl`, `jjwt-jackson`). |
| **Token Mechanism** | Dual-token | **Access Token** (hạn 15 phút) + **Refresh Token Rotation** (hạn 7 ngày lưu trong DB). |
| **BCrypt Password** | Spring Security | Mã hóa mật khẩu an toàn với muối ngẫu nhiên (salt). |

### 2.5. Thư viện tiện ích (Utilities & Mapping)
| Công nghệ | Phiên bản | Mục đích & Chi tiết |
| :--- | :--- | :--- |
| **Lombok** | 1.18.x | Giảm thiểu boilerplate code (`@Getter`, `@Setter`, `@Builder`, `@RequiredArgsConstructor`). |
| **MapStruct** | **1.5.5.Final** | Tự động sinh code ánh xạ hiệu năng cao giữa Entity và DTO tại compile-time (Zero runtime reflection). |
| **Jackson** | 2.x | Xử lý serialize/deserialize JSON, quản lý dữ liệu JSON linh hoạt. |
| **Spring Dotenv** | 4.0.0 | Nạp biến môi trường từ file `.env` vào cấu hình Spring (`application.yml`). |
| **Springdoc OpenAPI** | **2.8.5** | Tự động sinh tài liệu Swagger UI chuẩn OpenAPI 3 tại `/docs` và `/v3/api-docs`. |

---

## 3. Trí tuệ Nhân tạo & Thuật toán Chấm điểm (AI & Scoring Engine)

### 3.1. Nền tảng AI (Spring AI & Gemini)
- **Framework**: **Spring AI 2.0.1** (`spring-ai-starter-model-openai`, `spring-ai-vector-store`).
- **Mô hình ngôn ngữ lớn (LLM)**: **Google Gemini (gemini-2.5-flash / gemini-1.5-flash)** kết nối qua chuẩn giao thức **OpenAI-Compatible Endpoint** (`https://generativelanguage.googleapis.com/v1beta/openai`).
- **Mô hình Vector Embedding**: **Google text-embedding-004** (768 chiều vector).
- **Trách nhiệm của LLM trong hệ thống**:
  1. **CV Parsing**: Phân tích text thô từ Tika, trích xuất cấu trúc chuẩn `ResumeStructuredData` (họ tên, kỹ năng, kinh nghiệm làm việc theo năm, học vấn, danh sách dự án).
  2. **JD Parsing**: Trích xuất `JdStructuredData` (chức danh, kỹ năng bắt buộc - required skills, kỹ năng ưu tiên - preferred skills, số năm kinh nghiệm tối thiểu, bậc học yêu cầu).
  3. **Explanation Generation**: Viết phần tóm tắt và lời khuyên cải thiện CV bám sát các số liệu matched/missing mà Scoring Engine đã tính toán (chống bịa đặt thông tin - anti-hallucination).

### 3.2. Động cơ tính điểm 4 thành phần (Transparent 4-Component Scoring Engine)
Điểm số phù hợp ($S_{total} \in [0, 100]$) được tính toán theo công thức chuẩn:

$$\text{Score} = (W_{skill} \times S_{skill}) + (W_{semantic} \times S_{semantic}) + (W_{exp} \times S_{exp}) + (W_{edu} \times S_{edu})$$

| Thành phần | Trọng số ($W$) | Thuật toán & Phương pháp tính |
| :--- | :---: | :--- |
| **1. Skill Match** | **45%** | So khớp từ điển kỹ năng chuẩn hóa (Canonical Skills & Alias Graph). Chia tỷ lệ: Kỹ năng bắt buộc (70%), Kỹ năng ưu tiên (30%). Điểm: Khớp chính xác = `1.0`, Khớp alias/nhóm tương đương = `0.5`, Thiếu = `0.0`. |
| **2. Semantic Match** | **25%** | Tính **Cosine Similarity** giữa vector nhúng của CV và JD bằng mô hình `text-embedding-004`. Kết quả được hiệu chuẩn tuyến tính (calibration) theo dải $[\text{lo}=0.50, \text{hi}=0.90]$ để phản ánh chính xác ngữ nghĩa thực tế. |
| **3. Experience Match** | **20%** | Kết hợp giữa: (1) Tỉ lệ số năm kinh nghiệm thực tế so với yêu cầu JD (50%), (2) Mức độ liên quan của các dự án thực tế trong CV (50%). |
| **4. Education Match** | **10%** | Phân cấp bậc học theo thang thứ bậc: `PHD` (4) > `MASTER` (3) > `BACHELOR` (2) > `COLLEGE` (1) > `HIGH_SCHOOL` (0). Bằng hoặc cao hơn yêu cầu = 100 điểm, kém 1 bậc = 50 điểm, kém từ 2 bậc trở lên = 0 điểm. |

---

## 4. Frontend Tech Stack

### 4.1. Core & Build System
| Công nghệ | Phiên bản | Mục đích & Chi tiết |
| :--- | :--- | :--- |
| **React** | **19.2** | Thư viện giao diện chính, tận dụng các cải tiến mới nhất của React 19. |
| **TypeScript** | **~6.0** | Định kiểu tĩnh toàn diện, hạn chế tối đa lỗi runtime, đồng bộ kiểu dữ liệu API DTO. |
| **Vite** | **8.3** | Build tool thế hệ mới siêu nhanh, hỗ trợ Hot Module Replacement (HMR) tức thì. |
| **React Router DOM** | **7.18** | Điều hướng Single Page Application (SPA), hỗ trợ Public Routes, Protected Routes, Role-based Routes. |

### 4.2. Quản lý Trạng thái & Data Fetching (State & Cache)
| Công nghệ | Phiên bản | Mục đích & Chi tiết |
| :--- | :--- | :--- |
| **Zustand** | **5.0** | Quản lý state toàn cục siêu nhẹ (Auth Store lưu trữ thông tin user, tokens, trạng thái login). |
| **TanStack React Query**| **5.104** | Đồng bộ dữ liệu máy chủ, quản lý cache, loading/error states tự động. |
| **Axios** | **1.20** | HTTP client kết nối REST API, cấu hình interceptors tự động đính kèm JWT Bearer và xử lý refresh token. |

### 4.3. Giao diện & Trải nghiệm người dùng (Styling & Design System)
| Công nghệ | Phiên bản | Mục đích & Chi tiết |
| :--- | :--- | :--- |
| **Tailwind CSS** | **v4.3** | Framework CSS utility-first bản mới nhất với engine hiệu năng cao `@tailwindcss/vite`. |
| **Frosted Glassmorphism**| Custom CSS | Thiết kế đa tầng hiện đại: khung kính mờ phản chiếu ánh sáng (`backdrop-blur-2xl`, viền kính, ambient glowing orbs). |
| **Japanese Matcha Theme**| Custom Theme | Bảng màu **Matcha Latte** dịu mát, sang trọng (`#c8eac2` cho pill active, `#174726` Deep Ceremonial Matcha cho text/icon chuẩn tương phản AAA). |
| **Lucide React** | **1.50** | Bộ icon vector sắc nét, đồng bộ cho toàn bộ giao diện web. |
| **Sonner** | **2.0** | Thư viện hiển thị toast notification thanh lịch, mượt mà. |
| **Recharts** | **3.10** | Vẽ biểu đồ trực quan hóa dữ liệu điểm số, phân tích kỹ năng và lịch sử screening. |

### 4.4. Xử lý Form & Validation
| Công nghệ | Phiên bản | Mục đích & Chi tiết |
| :--- | :--- | :--- |
| **React Hook Form** | **7.89** | Quản lý biểu mẫu hiệu năng cao (uncontrolled components), giảm thiểu re-render. |
| **Zod** | **3.25** | Khai báo schema và kiểm tra dữ liệu đầu vào phía client (`loginSchema`, `registerSchema`). |
| **@hookform/resolvers** | **5.9** | Cầu nối tích hợp Zod schema vào React Hook Form. |

---

## 5. DevOps, Hạ tầng & Triển khai (DevOps & Tooling)

| Thành phần | Công nghệ | Chi tiết triển khai |
| :--- | :--- | :--- |
| **Containerization** | **Docker** | Đóng gói môi trường chạy chuẩn hóa. |
| **Multi-service Setup** | **Docker Compose** | Khởi chạy cụm dịch vụ phụ trợ: MySQL 8.4 Server và Redis Stack Server chỉ với 1 lệnh `docker compose up -d`. |
| **File Storage** | Local / Cloud-ready | Thiết kế theo interface `FileStorage` lưu tại `./uploads/resumes`, sẵn sàng cắm module AWS S3 / Cloudflare R2 khi production. |
| **Linter** | **Oxlint** | Linter Rust-based siêu nhanh cho mã nguồn JavaScript/TypeScript. |
| **Quản lý mã nguồn** | **Git & GitHub** | Quy ước commit rõ ràng (`feat:`, `fix:`, `refactor:`), quản lý bí mật qua `.env`. |

---

## 6. Bảng tổng hợp phiên bản chính (Quick Summary Matrix)

```
[Screenly Platform]
├── Frontend: React 19.2 + TypeScript 6 + Vite 8 + Tailwind CSS v4 + Zustand 5
├── Backend:  Java 21 LTS + Spring Boot 4.1.1 (Modular Monolith)
├── Database: MySQL 8.4 LTS + Flyway Migration
├── Cache & Vectors: Redis Stack Server (Redis VectorStore)
├── AI Engine: Spring AI 2.0.1 + Google Gemini (Flash) + text-embedding-004
├── Security: Spring Security 6 + JJWT 0.11.5 (Access + Refresh Token Rotation)
└── Document Parser: Apache Tika 2.9.2 (PDF / DOCX)
```
