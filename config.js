/* لمّة — إعدادات الاتصال بسوبابيز (المكان الوحيد اللي فيها العنوان والمفتاح).
   غيّر القيمتين هنا وبس، كل البرنامج بيقرا منهم.

   - supabaseUrl: عنوان المشروع (Project URL).
   - supabaseKey: المفتاح العام اللي بيبدأ بـ sb_publishable (أو anon key القديم).
     المفتاح ده آمن في المتصفح لأنه محكوم بسياسات RLS.

   ممنوع تمامًا تحط المفتاح السري (service_role) هنا أو في أي ملف في البرنامج.

   سيب القيمتين فاضيين لو عايز تشغل البرنامج على الجهاز بس بالبيانات التجريبية. */
window.LAMMA_CONFIG = {
  supabaseUrl: 'https://udwmliemrwbkclcqmnaa.supabase.co',
  supabaseKey: 'sb_publishable_huiqpkyvAZN-F0qC1LEZ7Q_Jju1-4jl'
};
