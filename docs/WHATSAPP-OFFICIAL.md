# KOWI IA WhatsApp oficial

Ruta independiente `/api/integrations/whatsapp/official`. El piloto conserva su callback, aplicación y despliegue. Para compartir una aplicación Meta sería necesario diseñar el enrutamiento de ambos números antes de cambiar su callback.

Producción empieza cerrada. Configurar exclusivamente para el entorno y proyecto correctos las variables KOWI_WA_PHONE_ID, KOWI_WA_WABA_ID, KOWI_WA_GRAPH_VERSION, KOWI_WA_VERIFY_TOKEN, KOWI_WA_APP_SECRET, KOWI_WA_TOKEN, KOWI_WA_HASH_KEY y KOWI_WA_OPENAI_KEY. Verificar en Meta la correspondencia del identificador con el número oficial. La clave HMAC requiere al menos 32 caracteres aleatorios.

Los temas IDEA, NEGOCIO y APRENDIZAJE envían instrucciones fijas a OpenAI. El resto recibe el menú. El servicio no almacena conversaciones. La reserva de gasto es acumulativa, en millonésimas de euro. Un administrador debe aprobar el saldo y fijar un coste conservador por intento, con margen para tarifas, cambio e impuestos. Reconciliar con facturación antes de reponer. Un error de proveedor consume la reserva. La fecha de cuota diaria corresponde a Madrid. Un pico superior a 40 reservas en un minuto detiene el canal.

El envío de alertas está suspendido en Preview porque pg_net permite lectura de su cola a roles de aplicación. No depositar credenciales de correo para ese transporte. Los incidentes se registran localmente. Antes de activar, desplegar y probar el envío por un proceso de servidor y verificar el correo del CEO. La tarea horaria conserva reservas durante 48 horas e incidentes durante 30 días. No hay exportación de datos sensibles.

Verificar las condiciones de Meta para AI Providers, la configuración de entrenamiento, los contratos y transferencias, el aviso de privacidad y la base jurídica antes de permitir usuarios nuevos. La aceptación de un envío por Graph no acredita entrega. La prueba final requiere una conversación desde un teléfono nuevo, acuse de entrega y verificación de gasto real.

Para cerrar el canal, desactivar la fila singleton de kowi_wa_guardian.policy. Para retirar el código, revertir el commit o volver al despliegue anterior. Para retirar las tareas, desprogramar kowi-wa-guardian-alert y kowi-wa-guardian-retention con cron.unschedule. Conservar la evidencia de incidentes según los plazos aplicables. No eliminar extensiones compartidas.

Las pruebas requieren KOWI_WA_ENABLED=true y una lista explícita KOWI_WA_TESTERS. KOWI_WA_PUBLIC=true solo permite nuevos usuarios en producción. La URL de Supabase debe coincidir con el proyecto esperado para VERCEL_ENV. El presupuesto se mantiene cerrado de forma independiente en base de datos.

El techo autorizado es 20 EUR acumulados. El saldo operativo permanece en cero hasta validar la tarifa y la configuración de todos los proveedores.
