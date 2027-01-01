/* لمّة — إعدادات الاتصال بسوبابيز (المكان الوحيد اللي فيها العنوان والمفتاح).
   غيّر القيمتين هنا وبس، كل البرنامج بيقرا منهم.

   - supabaseUrl: عنوان المشروع (Project URL).
   - supabaseKey: المفتاح العام اللي بيبدأ بـ sb_publishable (أو anon key القديم).
     المفتاح ده آمن في المتصفح لأنه محكوم بسياسات RLS.

   ممنوع تمامًا تحط المفتاح السري (service_role) هنا أو في أي ملف في البرنامج.

   سيب القيمتين فاضيين لو عايز تشغل البرنامج على الجهاز بس بالبيانات التجريبية. */
window.LAMMA_CONFIG = {
  supabaseUrl: 'https://udwmliemrwbkclcqmnaa.supabase.co',
  supabaseKey: 'sb_publishable_huiqpkyvAZN-F0qC1LEZ7Q_Jju1-4jl',

  // مين يفتح الأول:
  //   'customer' = تطبيق العملاء (الافتراضي)
  //   'staff'    = دخول الموظفين والإدارة على طول
  // سيبها فاضية عشان البرنامج يحددها من مسار الموقع تلقائي:
  //   أي نشر تحت /lamma-staff/ بيفتح على دخول الموظفين.
  entry: ''
};

// عنوان تطبيق العملاء — الـQR اللي على الترابيزة بيفتح عليه
window.LAMMA_CUSTOMER_URL = 'https://la-mma.pages.dev';
