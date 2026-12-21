plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
}

// Override with -PapiBase=https://<deployment>.convex.site/api/agent/v1
val apiBase = (project.findProperty("apiBase") as String?) ?: "https://fast-mongoose-924.convex.site/api/agent/v1"

android {
    namespace = "markets.buzzer"
    compileSdk = 36

    defaultConfig {
        applicationId = "markets.buzzer"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "0.1.0"
        buildConfigField("String", "API_BASE", "\"$apiBase\"")
        buildConfigField("String", "BASE_RPC", "\"https://api.devnet.solana.com\"")
        buildConfigField("String", "PROGRAM_ID", "\"yZUKaoPTHCX2MZmdrUim2EcoYjQJukz8YoWNAmnZ7Q9\"")
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
}

kotlin {
    jvmToolchain(17)
}

dependencies {
    implementation(platform(libs.compose.bom))
    implementation(libs.compose.ui)
    implementation(libs.compose.foundation)
    implementation(libs.compose.material3)
    debugImplementation(libs.compose.tooling)
    implementation(libs.activity.compose)
    implementation(libs.navigation.compose)
    implementation(libs.lifecycle.runtime.compose)
    implementation(libs.lifecycle.viewmodel.compose)
    implementation(libs.datastore.preferences)
    implementation(libs.serialization.json)
    implementation(libs.okhttp)
    implementation(libs.coil.compose)
    implementation(libs.coil.okhttp)
    implementation(libs.mwa.ktx)
    implementation(libs.splashscreen)
    implementation(libs.work.runtime)
    testImplementation(libs.junit)
}
