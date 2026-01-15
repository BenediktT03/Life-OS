use tauri_plugin_sql::{Migration, MigrationKind};

const INIT_SQL: &str = include_str!("../migrations/0001_init.sql");
const CORE_SQL: &str = include_str!("../migrations/0002_core.sql");
const CLEANUP_SQL: &str = include_str!("../migrations/0003_cleanup_indexes.sql");
const MACROS_SQL: &str = include_str!("../migrations/0004_macros_recipes_indexes.sql");
const CAL_SQL: &str = include_str!("../migrations/0005_calendar_profile.sql");
const DAILY_TODOS_SQL: &str = include_str!("../migrations/0006_daily_todos.sql");


#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let migrations = vec![
        Migration { version: 1, description: "init", sql: INIT_SQL, kind: MigrationKind::Up },
        Migration { version: 2, description: "core", sql: CORE_SQL, kind: MigrationKind::Up },
        Migration { version: 3, description: "cleanup_indexes", sql: CLEANUP_SQL, kind: MigrationKind::Up },
        Migration { version: 4, description: "macros_recipes_indexes", sql: MACROS_SQL, kind: MigrationKind::Up },
        Migration { version: 5, description: "calendar_profile", sql: CAL_SQL, kind: MigrationKind::Up },
        Migration { version: 6, description: "daily todos", sql: DAILY_TODOS_SQL, kind: MigrationKind::Up },
    ];

    tauri::Builder::default()
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:lifestack.db", migrations)
                .build(),
        )
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}


