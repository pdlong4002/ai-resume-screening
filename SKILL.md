
---
name: clean-fqn-imports
description: Dọn các fully-qualified class name (FQN) viết inline trong code Java như `java.util.Collection<Long>`, `org.springframework.data.domain.Pageable`, thay bằng tên ngắn + thêm `import` ở đầu file. Dùng khi user nhắc "làm sạch import", "FQN", "bỏ java.util. inline", hoặc sau khi AI sinh code Java mà trong thân class còn tên đầy đủ.
---
# Clean FQN → import (Java)

## Mục tiêu

Biến code như:

```java
List<MatchResult> findByResumeIdInAndJdId(java.util.Collection<Long> resumeIds, Long jdId);
```

thành:

```java
import java.util.Collection;
...
List<MatchResult> findByResumeIdInAndJdId(Collection<Long> resumeIds, Long jdId);
```

## Quy trình

1. **Tìm FQN** trong các file `.java` được chỉ định (mặc định: các file vừa sửa, hoặc `src/main/java` + `src/test/java` nếu user bảo quét toàn bộ). Gợi ý lệnh:

```bash
   grep -rnE '\b(java|javax|jakarta|org|com|io)\.[a-z0-9_]+(\.[a-z0-9_]+)*\.[A-Z][A-Za-z0-9_]*' src --include=*.java \
     | grep -vE '^\S+:\s*[0-9]+:\s*(package|import)\b'
```

2. **Với mỗi FQN** (vd `java.util.Collection`):
   - Thêm `import java.util.Collection;` nếu chưa có (không tạo import trùng).
   - Thay mọi chỗ dùng FQN trong thân file bằng tên ngắn (`Collection`).
3. **Sắp xếp lại import** theo style hiện có của file/project (thường: static import riêng, còn lại theo alphabet). Không xóa import đang dùng, không đụng import wildcard sẵn có trừ khi user yêu cầu.
4. **Build kiểm tra**: `./mvnw -q compile` (hoặc `./gradlew compileJava`). Nếu lỗi do import thì sửa lại, không bỏ qua.

## Trường hợp đặc biệt (quan trọng)

- **Xung đột tên ngắn**: nếu file đã dùng/import class cùng tên khác package (vd `java.util.Date` vs `java.sql.Date`, `java.util.List` vs `java.awt.List`) → **giữ FQN** cho class đến sau, KHÔNG import đè.
- **Cùng package** với file hiện tại → không cần import, chỉ rút gọn tên.
- **`java.lang.*`** (String, Long, Integer, Object…) → rút gọn, KHÔNG thêm import.
- **Nested/inner class**: `java.util.Map.Entry` → import `java.util.Map`, dùng `Map.Entry` (hoặc import `java.util.Map.Entry` nếu file đã dùng kiểu đó).
- **Generic & annotation**: xử lý cả `java.util.Collection<Long>`, `@org.springframework.stereotype.Service`, `org.springframework.data.domain.Page<T>`, kiểu trả về, tham số, field, biến cục bộ, `throws`, `new`, cast.
- **Không đụng**:
  - dòng `package` và `import`
  - chuỗi trong `"..."` (vd tên class trong config, `@Query` JPQL có `com.example.Entity`)
  - comment; riêng Javadoc `{@link java.util.List}` có thể rút gọn nếu đã import
  - file generated (`target/`, `build/`, `generated-sources/`)
- **Static call**: `java.util.Collections.emptyList()` → import `java.util.Collections` rồi `Collections.emptyList()`.
- **Lombok/Spring Data/JPA**: khi gặp `jakarta.persistence.*` vs `javax.persistence.*`, giữ đúng namespace mà project đang dùng, không đổi.

## Báo cáo cuối

Liệt kê ngắn: số file đã sửa, các import đã thêm, và các FQN **cố ý giữ lại** (kèm lý do xung đột).
