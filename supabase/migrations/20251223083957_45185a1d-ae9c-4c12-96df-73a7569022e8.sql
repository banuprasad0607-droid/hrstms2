-- Update the handle_new_user function to make first user an approved admin
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_count INTEGER;
BEGIN
  -- Count existing users
  SELECT COUNT(*) INTO user_count FROM public.profiles;
  
  -- If this is the first user, make them an approved admin
  IF user_count = 0 THEN
    INSERT INTO public.profiles (id, email, full_name, department, phone, status)
    VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data ->> 'full_name', 'Admin User'),
      COALESCE(NEW.raw_user_meta_data ->> 'department', 'Administration'),
      COALESCE(NEW.raw_user_meta_data ->> 'phone', ''),
      'approved'
    );
    
    -- Assign admin role to first user
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin');
  ELSE
    -- Regular user flow - pending status
    INSERT INTO public.profiles (id, email, full_name, department, phone, status)
    VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
      COALESCE(NEW.raw_user_meta_data ->> 'department', ''),
      COALESCE(NEW.raw_user_meta_data ->> 'phone', ''),
      'pending'
    );
    
    -- Default role is employee
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'employee');
  END IF;
  
  RETURN NEW;
END;
$$;